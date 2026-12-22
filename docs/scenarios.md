# Scenarios (M5.3, Task 15)

Eleven hand-made challenges with a deadline, objectives, medals and a score. Pick one from the main menu (**Scenarios**) or the **Scenarios** tab of the New Game dialog; it starts through the normal reload path `?scenario=<id>` (size, seed, terrain preset, start season, money, unlock mode and the rules all come from the definition). Every scenario is open from the start (no medal gating). The tutorial is a different thing: it stays the fixed 64 map (seed 61) and is untouched.

**No import, export or sharing of scenario files (D8).** Scenarios are bundled JSON in `src/config/scenarios/`; the only way in is the index there (`tests/repo/noSharing.test.ts` greps for it).

## How a scenario plays

* **Deadline** in game days since the start (`{days}`, `{months}` = 15 days, `{years}` = 180 days; see `docs/time-flow.md`). The HUD card shows it in the game calendar: *Year 2, Month 3 · 41 days left*.
* **Objectives**: `fact op target`, a weight (score points), `mandatory`, optional `hold` (must stay met for N days) and `by` (must be met by then). `>=` / `>` objectives **latch** when met. `<=` / `<` objectives are *caps*: met while the value is within the cap; a cap on a monotonic fact (incidents, guests ...) that is exceeded is **failed for good**.
* **Ready**: when every mandatory objective is met the card offers **Finish now (Silver)**. The scenario also ends by itself when *every* objective is met (win) or at the deadline: a win if ready, otherwise a loss ("Time is up"). Finishing early keeps the speed bonus.
* **Lost** when: the resort goes bankrupt (`failure.bankrupt`), a mandatory objective is failed, the rating stays below X stars for N months (`failure.ratingBelow`), or the deadline passes while not ready.
* **Score** = weights of the met objectives + `speedBonus` x (time left / deadline) + `marginBonus` x clamp(margin fact / par). **Medals**: bronze = every mandatory objective met; silver / gold additionally need their listed objectives and `minScore`.
* **After a win**: the result dialog (auto-pause) offers *Continue playing (sandbox mode)* (objectives off, everything unlocked, the goal card is back), *Retry* and *Back to menu*; Esc dismisses it (the HUD card keeps a *Results* button). The dialog shows the medal, reason, score, days, the objective breakdown and the previous best.
* The **scenario card** (`st-scenario-card`) replaces the goal-chain card in the same right-column zone (`right-goals`); the objective list scrolls inside its 260 x 140 footprint (unmet required objectives first). Scenario games pause the goal chain (no grants) and keep the Level system off, unless `unlocks: 'career'` (then the chain runs hidden because levels need its chapters).
* Results go to the local **profile** (`src/persist/ProfileStore.ts`): best medal, best score, fewest days, attempts and wins per scenario, in its own IndexedDB database `slope-profile` (LocalStorage fallback), never touched by save slots.

## Schema (`src/sim/scenario/ScenarioDef.ts`)

| field | meaning |
|---|---|
| `id`, `name`, `blurb`, `tagline` | slug (also the file name), picker texts (tagline: plain, a light joke now and then, D4) |
| `stars` | difficulty 1..5 |
| `mapSize`, `seed`, `preset`, `startSeason`, `difficulty?` | fixed map and start |
| `startDay` (0.14.0, optional, 0..179) | exact start day of the year (sim day 0 = 1 April, 30 = 1 June); without it a season start is the season's first day + 10 (`startSeason: 'summer'` = 11 June) |
| `startMoney` (or `null` = difficulty default), `startLoan` | money (before the optional Starter loan) |
| `unlocks` | `'all'` (everything, no levels) / `'career'` (levels + unlocks) / list of gated items (`'lift:funicular'`; the rest of the gated items are locked) |
| `starter` | `'empty'` (lodge only) / `'prebuilt'` (the sandbox starter resort) / `'rescue'` (0.13.0: the run-down resort of Second Chance Peak, `src/game/rescueResort.ts`) / `{buildings:[...]}` (custom list placed through the placement API, free of charge) |
| `modifiers` | see below |
| `objectives[]`, `deadline`, `medals`, `failure`, `score` | see above; `failure` also takes `foreclosure {days, floor}` (0.13.0: the bank forecloses after `days` continuous days below -`floor` dollars, `Finance.autoBankruptcyDays` / `Floor`; without it the difficulty default applies) |

**Modifiers** (all optional, hooks installed in `createSim`): `snowMultiplier` (0.2..3, daily snowfall depth: `SnowCover.snowfallMult`), `weatherHarsh` (0..2: more wet days and heavy ones, `Weather.harsh`, same RNG draws), `guestMix` (per guest type arrival weight: `Spawner.mixBias`), `costMultipliers {construction, upkeep, wages}`, `disabledBuildings` (locked with "Not available in this scenario" in the dock, the placement validator and the bot), `noLoans` (`Loans.disabled`), `startingDebt {amount, ratePct, termMonths, deposit?}` (a loan that exists from day one; its cash is added to the start money unless `deposit: false`: the money is long spent, the scenario only has the debt; with `deposit: false` the loan is also tracked for the `loansCleared` fact), `startRating` (0.13.0, 0.5..5: the rating's first sample is scaled down to about this many stars and then recovers at the normal daily smoothing pace; `Rating.startScore`, nothing changes when absent), `bearsMax` (fixed bear count), `eventBias {incidents, avalanche}` (injury risk, slab loading `Avalanche.gainMult`).

**Fact catalogue** (objective `fact`; `arg` in brackets): `lifetimeGuests`, `bestDayGuests`, `familyGuests`, `summerGuests`, `stars`, `happiness` / `familyHappiness` (percent, sampled at noon), `money`, `debt`, `monthlyProfit`, `annualProfit` (12 months), `profitMonths`, `buildings` (building id, active ones), `liftsOpen` (lift kind, optional), `liftKinds`, `pisteTiles` (difficulty 1-4, optional), `trailTiles`, `hikeTiles`, `mtbTiles`, `highTrailTiles` (top third of the mountain), `openDays` (days with an open lift and piste at noon), `groomedNights`, `rescues`, `incidents` (`created` / `hospitalised` / `severe` / `wildlife`), `level` (needs `unlocks: 'career'`). **0.14.0 summer facts**: `festivalsHeld` (arg = a festival id, from `EventCalendar.history`, monotonic), `mtbCourses` (valid downhill courses, arg 3 / 4 = trail difficulty), `summerActivities` (different kinds among campground, zoo, viewpoint / treehouse, quad, crag, rafting, canyoning, tackle hut, spa, alpine coaster, adventure park: `src/config/summer.ts`, derived), `tourRiders` (cumulative riders of the rafting / canyoning / quad bases, a demolished base keeps its riders; `scenario` v4 `tours` / `toursLast`). **0.13.0 facts**: `daysWithoutBreakdown` (OPEN days, sampled at noon, since the last lift breakdown of any lift; an autumn close does not count; saved in `scenario` v3 as `clean`) and `loansCleared` (1 once the tracked starting loan is repaid in full, `Loans.startingCleared`, `Loans.startingId` is saved only when set). **0.10.0 content facts** (Race Town, Freestyle Valley, Wellness Retreat): `raceDays` (Club Race days held; monotonic), `worldCupsHeld` (monotonic), `raceCourses` (valid ski race courses; `arg` = run difficulty 3 red / 4 black, none = any), `snowParks` (valid parks), `parkJams` (Park Jam days held; monotonic), `spaVisits` (guests served by the Thermal Spas that stand), `hotSpringSpas` (active spas with a spring in reach, derived), `weddings` (chapel weddings held; monotonic). Sources: `RaceDay.held` and `ParkJam.held` (new lifetime counters: the capped `results` lists cannot back a count; saved only when > 0 in `raceCourse` v3 / `snowPark` v3 `jam.held`, an older save loads with the length of its results; hashes of worlds without a race or jam are unchanged), `EventCalendar.history.worldCup` (already saved), the spas' `stats.served`, `AttractionSystem.hotSpring`, `Wedding.count` (already saved). `ScenarioWorld` reads them through optional hooks (a fixture without them reads 0).

**Weddings in scenarios**: `wedding.enabled` is off in every scenario except one whose objectives count `weddings` (Wellness Retreat; the schedule is the same seeded plan, the only sim effect is the small feast income).

**Strict validator** (`validateScenario`, run on import of every shipped file and in the unit tests): unknown keys rejected (with the path), ranges, building ids / lift kinds / gated items / facts / arguments resolved, deadline > 0 (7 days .. 10 years), objective deadlines and holds inside the scenario, unique ids, at least one mandatory *goal* (a scenario with only a cap would be won on day one), medal references resolvable, `bronze` empty, `minScore` ordered and below the best possible score, starter buildings not disabled.

## Save

Module `scenario` v4 (v4 0.14.0 `tours`; v3 0.13.0 `clean`; v2 0.10.0 spa visits; older saves load) (after `progression`): definition id + version + objective states + counters + start day + result + sandbox flag. A save without it (old saves) or with another id loads as a normal game / restarts the clock; the rules are re-applied from `config.scenario`, which the `config` module stores. The runner is deterministic (no RNG, evaluated on `day:changed`; counters on `guest:arrived` and the noon hour): two runs hash identically (`tests/sim/scenario.test.ts`). Events: `scenario:objective`, `scenario:finished {result, medal, score, reason}`. Debug: `__slope.scenario.forceResult('won' | 'lost')`, `.view()`.

## The eleven scenarios

| # | id | map | seed | preset | start | deadline | stars | rules | required objectives | bonus (medals) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `first-tracks` | 64 | 54 | gentle | winter | 1 year | 1 | none | 500 guests, 3 stars | ski school, month with $20k profit, 3,000 guests, month with $30k profit |
| 2 | `family-valley` | 128 | 90 | gentle | winter | 2 years | 2 | guest mix: family x2.5, solo / adventure x0.6 | 3,500 family guests, ski school, kids' ground, playground, 3.5 stars | 4 stars, family happiness 85% for a month, 6,000 family guests, $120k profit over 12 months |
| 3 | `powder-dreams` | 128 | 153 | peaks | winter | 1 year | 3 | snowfall x0.3 | lifts open 55 days, 6 snow cannons, 2,500 guests | groom 15 nights, 3.5 stars, lifts open 100 days, 4,000 guests |
| 4 | `summer-escape` | 128 | 80 | lakeland | summer | 6 months | 3 | none | 25 trail tiles, Alpine Farm, 400 summer guests | 20 MTB tiles, 4 stars, 20 trail tiles in the top third, 800 summer guests |
| 5 | `freestyle-valley` | 128 | 77 | balanced | winter | 2 years | 3 | guest mix: adventure x1.5, $70k | a snow park (by 45 days = 3 months), a Halfpipe, 16 Park Jam days, 3.5 stars | 2 snow parks, 24 Park Jam days, 8,000 guests, guests 80 % happy for a month |
| 6 | `wellness-retreat` | 128 | 173 | lakeland | winter | 2 years | 3 | guest mix: couple x1.5, VIP x1.4, solo x0.7, adventure x0.6, $120k, weddings ON | a Hot Spring Spa, a Luxury Hotel, a chapel, 1,200 spa visits (cumulative: a demolished spa keeps its visits), 3.5 stars | 4 weddings (random, bonus only), a second spa, $250k profit over 12 months |
| 7 | `safe-slopes` | 128 | 97 | peaks | winter | 1 year | 4 | harsh weather x1.5, incidents x2.5, avalanche loading x3, 4 bears | patrol hub, 2 first-aid huts, ranger station, 2,700 guests, under 60 incidents | fewer than 3 in hospital, nobody in hospital, 3.5 stars |
| 8 | `race-town` | 128 | 140 | peaks | winter | 2 years | 4 | $90k | a race course on a red / black run (by 60 days = 4 months), 16 Club Race days, 3.5 stars | the World Cup (bonus, gold), a black-run course, $150k profit, 8,000 guests, 4 stars for a month |
| 9 | `lakeside-summer` | 128 | 103 | lakeland | summer (1 Jun, `startDay` 30) | 4 months (to 30 Sep) | 4 | $145k, village only (Base Lodge, parking, toilets), snowmaking + grooming buildings off | 34 trail tiles, 7 summer activities, a Downhill Race, the Summer Music Festival, 550 guests, 3.5 stars for 10 days | the Mountain Concert (gold), 250 tour riders (gold), 15 top-third trail tiles, $40k in a month |
| 10 | `second-chance-peak` | 128 | 61 | balanced | autumn (11 Oct) | 2 years | 4 | $15k cash, a $180k loan (9 %, 36 months) that came with NO cash, rating seeded to 2 stars, foreclosure after 120 days below -$50k, no new loans | the old chair 30 open days without a breakdown, a patrol hub (by 6 months), 4 stars for 15 days, guests 75 % happy for 15 days, repay the starting loan, $80k profit over 12 months | 4.5 stars, 12 profit months, 8,000 / 12,000 guests |
| 11 | `alpine-giant` | 256 | 46 | balanced | winter | 3 years | 5 | $150k cash + $300k starting debt (6.5 %, 10 years) | 10,000 guests, $40k profit over 12 months | repay the bank, 4 stars, 18,000 guests, $100k profit over 12 months |

All three use `unlocks: 'all'` (owner answer 2026-12-03): the level gates of the race days, Park Jam and the World Cup are not asked in a level-free scenario (`progression.open`), and no mandatory objective depends on a randomness (weddings are a bonus). The World Cup still needs 3.5 stars, a Base Lodge and a course, a $15,000 booking inside the festival start window (6 January to 15 February by `formatGameDate`, sim days 140-164 of the year; the cup runs 3 days and needs 5 days notice, so one chance per winter).

Deviation from the brief: *Alpine Giant* has no "reach level N" objective. Levels need goal chapters, and scenario games pause the goal chain (its grants would distort the calibration), so the level is not reachable there; the schema supports `level` for `unlocks: 'career'` scenarios.

Medal thresholds (`minScore` for silver / gold; gold also needs its listed objectives): first-tracks 140 / 150 + both clever objectives (3,000 guests, $30k month); family-valley 140 / 180 (+ 6,000 families, $120k); powder-dreams 150 / 190 (+ 100 open days, 4,000 guests); summer-escape 125 / 160 (+ top-third trails, 800 summer guests); alpine-giant 150 / 200 (+ 18,000 guests, $100k); safe-slopes 120 / 150 (+ nobody in hospital, 3.5 stars; silver needs "fewer than 3 in hospital").

## 0.10.0 scenarios: numbers, scripts, margins

* **Race Town** is one difficulty step above the other two (4 stars, owner answer); the World Cup is a gold bonus, not required. A 60-day winter has about 8 race weekends and the huts wait for the first income, so "4 club race days" fits the first winter with spare weekends; the 2-year deadline (360 days) holds a second winter as the fallback.
* **Wellness Retreat** starts in winter (spas are busiest in the cold; owner answer). Weddings are Saturdays only, `saturdayChance` summer .45 / spring + autumn .2 / winter .08; the seed 173 has 7 planned in the first year and 8 in the second (`tests/sim/scenarioReachability.test.ts` asserts >= 2 in year one and >= 4 in two years). **Deviation from the plan**: natural springs sit 40+ tiles from the village on every lakeland seed scanned (`scripts/analysis/wellnessSeedScan.ts`: nearest 40-60 tiles), so the scenario is played the way the Hot Spring Spa is documented (`docs/spa.md`): the player places a spring (Landscape tool, `planSpring`) within 3 tiles of the spa. The seed was chosen for good weddings and a buildable village; the blurb says so.
* **Bot scripts** (`src/game/botScripts.ts`, hooked into a `BotPolicy.script` {opening, daily}): Race Town repaints the main run red, puts both huts beside its ends, marks the course, books a Club Race on every free winter weekend and the World Cup when 3.5 stars and the window allow; Freestyle Valley marks the main run as a park, places the Halfpipe, books a Park Jam on every free winter weekend; Wellness Retreat places a spa beside a placed spring, the chapel, then the Luxury Hotel, each when the cash is there. Never part of the default bot (goldens unchanged).
* **Rudi**: `race.course.available`, `park.available`, `park.jam`, `chapel.suggest` already fire in the three; new `race.day.book` (a valid open course in winter and no race day ever held or booked) and `spa.build` no longer needs the 30 % couples / seniors share when the active scenario asks for a spa.
* `npm run scenarios:sanity [-- --shots 1 --out scen --only <id> --days 24]`: real page, the three scenarios: card text, a few days of scripted play, counters equal card values, save + reload identical.

### Human-like bot (`respectBudget`) and margins (`scripts/analysis/scenarioBudget.ts`, Normal difficulty)

The first calibration used the balance bot, which borrows $5M, builds the whole starter chain (about $110k) and then deducts the cost, so it starts with negative cash and its margins meant little. `BotOptions.respectBudget` (default off; the default bot and the goldens are untouched) builds one lift and its piste on the real start money, then the services a player buys first (`BUDGET_OPENING`: ticket office, parking, lodge, groomer garage, patrol hub, first aid, chalet, toilets), each only while the cash stays above a $8,000 reserve; everything later (scripts, wishes, the starter loan when cash is low) already respected the reserve.

| scenario | opening spend of the start money | cash after the opening | minimum cash | required set done | margin | bot result |
|---|---|---|---|---|---|---|
| race-town | $74.7k of $90k | $15.3k | $10.3k | day 35 (course day 10, 4 race days day 35) | 325 d (90 %) | won, bronze, 160 (World Cup day 27, 4 stars day 17, $150k profit day 211) |
| freestyle-valley | $60.4k of $70k | $9.6k | $9.6k (one starter loan: $-13.8k net of the loan) | day 42 (park day 1, Halfpipe day 2, 6 jams day 42) | 318 d (88 %) | won, bronze, 135 |
| wellness-retreat | $69.4k of $120k | $50.6k | $20.7k | day 104 (spa day 1, hotel day 23, 1,200 visits day 104) | 256 d (71 %) | won, bronze, 110 |

Before (the $5M bot): opening spend $114k / $111k / $110k (negative cash after the opening on Race Town and Freestyle Valley, minimum cash -$24k / -$41k / +$9.6k), required sets done on day 56 / 42 / 254. The full chain does NOT fit the start money of Race Town or Freestyle Valley, which was the reviewer's static concern: the first race huts ($20k) need the opening to stop early, as the human-like bot does (huts on day 10, after the first ticket sales).

Changes made after this run (before -> after): Race Town club race days 8 -> 6 (with the 8 the budget bot only finished in the second winter: day 183, 49 % margin; first winter weekends are few once the huts wait for cash), course deadline 3 months (45 d) -> 4 months (60 d), silver 150 -> 175 and gold 185 -> 195 (the human-like bot scores 160, so silver must sit above it); Freestyle Valley park deadline 2 months (30 d) -> 3 months (45 d); a month is 15 days, the earlier "month 3 / month 2" notes in this file were wrong. Start money stayed (a test of $80k for Freestyle Valley changed nothing: the bot spends what it has and ends with the same cash). Wellness Retreat unchanged (objective label "Complete 1,200 spa visits"). Owner playtest 2026-12-03: Race Town club race days 6 -> 4, Wellness Retreat spa visits 2,000 -> 1,200 (labels 'Hold 4 club race days', 'Complete 1,200 spa visits'); medals unchanged (the budget bot still scores bronze: 160 / 135 / 110). Honest reading: all three are done with at least 54 % of the deadline left and no overdraft, but the scripted player books every weekend at once; a person will be slower, and the playtest decides the rest. Silver / gold: 175 / 195 (race-town), 150 / 170 (freestyle-valley), 130 / 165 (wellness-retreat).

## 0.14.0 Lakeside Summer (summer-only scenario)

A lakeside valley with no ski business (`.weave/plans/summer-scenario.md`; owner answers 2026-12-18, all the recommended defaults: one summer, this name, only snowmaking + grooming disabled, 4 stars, a starter village with no gondola, a Rudi tip only if nothing points at the race). 128 map, **seed 103** `lakeland`, `unlocks: 'all'`, Normal, `startDay` 30 = **1 June**, deadline 4 months = 60 days = **30 September**: the scenario never reaches winter (`tests/sim/scenarioSummerFacts.test.ts` ticks 59 days and asserts the season).

* **Start**: `{buildings: [baseLodge, parking, toilets]}` and **$145,000** (0.14.1: was $180,000; the budget bot ended with over $100k idle), no loan; no lift, no trail. `disabledBuildings`: `snowCannon`, `reservoir`, `groomerGarage`, `snowcatOutpost` (the Start / Timing Huts stay open for the downhill course). Nothing is gated: the Summer Music Festival (level 3 in Career) is open because `unlocks: 'all'` makes `progression.open` skip `minLevel`.
* **Seed scan** (`scripts/analysis/summerSeedScan.ts`: 128 / lakeland seeds 1..200 minus the taken ones, scored on lakes, forest, drop and skiable flank, then a real-placement count; then the budget bot's opening on every seed measured the MTB trail along the first lift): top by terrain 107 / 17 / 88 / 74 / 136 / 151; **103** chosen: 5 lakes, forest 0.38, skiable 0.66, drop 0.94, a **75 m** downhill trail (the course minimum is 50 m; the old seed 74 gave 45 m and could never be a course), 26 raft-base and 27 canyoning-base sites on the 2x2 sample, 295 crag sites. Other seeds that also work: 56, 108 (74-75 m).
* **Objectives** (required): *Open 34 tiles of hiking and biking trails*, *Open 7 different summer activities*, *Hold a Downhill Race* (`raceDays`; counts ski and downhill Club Races, and nothing else can feed it in summer), *Hold the Summer Music Festival* (`festivalsHeld musicFestival`, start window 11 Jun-11 Aug, $6,000, 3 stars), *Welcome 550 guests* (`summerGuests`), *3.5 stars for 10 days*. Bonus: *Mountain Concert* (`mountainConcertSummer`: needs a gondola / cable car, starts 1-10 Sep, runs 2 days, so it always ends before 1 Oct), *250 tour riders*, *15 trail tiles in the top third*, *$40,000 in a month*. Weights 15 / 20 / 15 / 15 / 25 / 15 (required, 105) + 30 / 25 / 15 / 20. Silver = score 130, **gold = concert + 250 tour riders + score 175**. Failure: bankrupt only.
* **Deviation from the owner answer**: the gold tour-rider goal is **250, not 600**. The budget bot with four bases carries 63-68 riders in the summer (a base takes about 2 riders a departure at this guest volume, 250 is about 4x), and no measured play comes near 600; the playtest decides whether 250 is still too high or too low.
* **Bot** (`lakesideScript` in `src/game/botScripts.ts`, policy `lakeside-summer`: trails along the lift, budget opening ticket office / lodge / chalet): the main bike trail repainted red with both huts and marked as a course, up to three Downhill Races on the first free weekends, the Summer Music Festival as soon as the rules allow, one cheap summer activity a day (campground, zoo, tackle hut, viewpoint, rafting base, crag, pier, canyoning, quad base; terrain-bound ones through a whole-map site search, `Bot.place`), the summer campaign. No gondola: the concert, the top-third trails and a real tour programme are left to a person.

| scenario | opening spend | minimum cash | required set done | margin | bot result |
|---|---|---|---|---|---|
| lakeside-summer | $29.2k of $145k | $74.0k (never below 0, final $98.5k, no loans; at $180k: $109.0k / $133.5k) | day 52 (trails, race, music, 3.5 stars all by day 11; the 550 guests are the clock) | 8 d (13 %) | won, bronze, 119 (678 guests, 4 stars, 8 activities, 3 Downhill Races, 63 tour riders; no silver: 130) |

The calibration changed these numbers from the plan's first guesses: guests 2,500 -> 550 (a summer resort draws about 9-11 guests a day here: the Summer Escape bot meets 487 in 90 days), trails 30 -> 34, activities 5 -> 7 (the bot builds 8), tour riders 600 -> 250. The calendar finding: `startSeason: 'summer'` starts on 11 June, so a 4-month deadline would end on 11 October; hence `startDay`. **Doing nothing loses** ("Time is up" on 1 October, no bankruptcy; pinned in the tests). Other seeds (56, 108, 88, 121) do NOT make 550 guests with this bot, the seed is part of the calibration.

* **Rudi**: nothing pointed at a downhill course, so one rule was added: `race.mtb.book` (the summer twin of `race.day.book`: a valid downhill course and no race day ever booked, held or running; a suggestion, never required). In this scenario `grooming.none` and `school.none` stay quiet (`summerOnly`: a scenario with `startDay` and a summer start); the first 20 days show marketing / patrol / toilets / summer-campaign / hiker-lunch tips and no ski advice (`tests/game/summerScenarioRudi.test.ts`).
* **Engine pieces** (scenario-only, no default changed, no golden moved): `startDay`, the four facts, `TourSystem.lifetimeRiders` (a pure read), `scenario` save v4 (`tours` / `toursLast`; a v1-v3 save loads with 0), `BotPolicy.budgetOpening`, `Bot.place` / `Bot.buildFar` public.
* `npm run scenarios:sanity -- --only lakeside-summer`: card, a few days of play, the festival running at the save, save + reload identical.

## 0.13.0 Second Chance Peak (rescue scenario)

A rescue: the player takes over a run-down, indebted resort and turns it around (`.weave/plans/rescue-scenario.md`; owner answers 2026-12-16: the bank can be repaid early, foreclosure only deep in the red, a bad starting rating that recovers at the normal pace, 4 stars and an AUTUMN start, the name and one joke). One of the ten scenarios, `unlocks: 'all'`, 128 map, seed 61, `balanced`, difficulty Normal, two years.

* **Start** (`starter: 'rescue'`, `src/game/rescueResort.ts`, numbers in `RESCUE`): 11 October (winter opens 20 days later), **$15,000** and a **$180,000** loan at 9 % over 36 months (about $5.7k a month) that arrived with no cash (`startingDebt.deposit: false`); no new loans (`noLoans`); an old two-seat **chair** (condition 35, 1,500 days old, last service 300 days ago = *critical*, so the breakdown risk is x3.4: it breaks about every week) and a **T-bar** (condition 70, 900 days, service *overdue*) with a blue and a red run; a car park, a ticket office, one shop and a **Mountain Hut** as the only food (no restaurant); **no** patrol hub, first aid, groomer, snowmaking or toilets; day pass 1.5x the market ($68) and food / shop markup 140 %. The rating starts at 2 stars (`startRating`) and, with the real resort being a 2.5-3 star one, is back there within about five days: the poor reputation is the real state of the resort, not a long memory.
* **Problems to find** (Rudi already points at them with existing tips: `lift.service` + `lift.worn` from day one, `grooming.none`, `season.winter` (no snowmaking), `rating.lowest`; from 0.13.1 `patrol.none` (the objective asks for the hub) and `price.fair` (1.5x start) show from day one, before the first guests (`tests/game/rescueRudi.test.ts`); no new Rudi rule, so nothing new can spam): (1) the chair breaks; a planned **service** (Operations) clears the overdue multiplier, an overhaul alone does not; (2) no snowmaking or groomer: the runs close in every thaw and ice up; (3) no patrol: injuries and a poor Safety score; (4) one hut for all the food; (5) prices above the market.
* **Objectives**: mandatory: *Old chair: 30 open days, no breakdown* (`daysWithoutBreakdown`, by 12 months), *Build a Ski Patrol Hub* (by 6 months), *Win back 4 stars for 15 days*, *Guests 75 % happy for 15 days*, *Repay the starting loan* (`loansCleared`; early repayment is supported, the whole balance, no penalty), *Earn $80,000 over 12 months*. Bonus: 4.5 stars, 12 profit months, 8,000 and 12,000 guests. Silver = 8,000 guests and score 170; gold = 4.5 stars, 12 profit months, both guest goals and score 230. Failure: bankrupt (also the automatic **foreclosure after 120 days below -$50,000**, `failure.foreclosure`), rating below 1.5 stars for 3 months, a failed mandatory objective.
* **Bot** (`rescueScript` in `src/game/botScripts.ts`, `second-chance-peak` policy; the bot does not rebuild a starter chain, it takes the resort as it is): prices back to the market, a planned service of the worn lifts when nobody rides, then the patrol hub, the groomer garage, a restaurant, a first-aid hut, toilets and a chalet as the cash allows, the starting loan repaid in full once the cash covers it plus $12k. `scripts/analysis/scenarioBudget.ts second-chance-peak` (respectBudget):

| scenario | opening spend | minimum cash | required set done | margin | bot result |
|---|---|---|---|---|---|
| second-chance-peak | $0 (the resort is a gift) | $4.6k (never below 0; the debt is not counted) | day 221 (chair 43, patrol 1, 4 stars 35, happy 15, $80k profit 81, bank repaid 221) | 139 d (39 %) | won, bronze, 205 (4.5 stars day 30, 12 profit months day 201, 6,100 guests: no silver) |

Other seeds (5, 11, 77, 90, 97, 140, 153) finish the required set on day 220-230 with a minimum cash of $4.2-4.8k. **Doing nothing loses**: with no patrol hub the scenario ends on day 90 ("Objective failed: Build a Ski Patrol Hub"); `tests/game/rescueScenario.test.ts` pins it.

Engine pieces (all scenario-only, every default untouched, no golden moved): `StarterSpec 'rescue'`, `startingDebt.deposit`, `Loans.startingId` / `startingCleared()` (saved only when set), `modifiers.startRating` (`Rating.startScore`, only the first sample), `failure.foreclosure` (`Finance` auto bankruptcy per scenario), the facts `daysWithoutBreakdown` and `loansCleared`, `scenario` save v3 (`clean`; a v1 / v2 save loads with 0). A thin-snow "sunny red run" was NOT engineered: snow depth is the same on both runs on this seed; the no-snowmaking / no-groomer problem is what closes them in a thaw (`weather:thaw`, docs/weather-events.md).

## Seed selection

(0.14.0: the summer scan is `scripts/analysis/summerSeedScan.ts`, above.)

`scripts/analysis/scenarioSeedScan.ts` (the same idea as the tutorial scan, `src/tutorial/scenario.ts`): for a size and preset it generates the terrain of seeds 1..200, scores it by concept and then builds the starter chain on the best candidates, rejecting any seed with a placement failure.

```
SCAN_SIZE=128 SCAN_PRESET=peaks SCAN_FOCUS=snow npx vite-node scripts/analysis/scenarioSeedScan.ts
```

`SCAN_FOCUS`: `easy` (skiable flank + drop + lakes, the tutorial score), `family` (skiable-heavy, gentle), `snow` (largest vertical drop + relief), `summer` (lakes + forest + skiable), `giant` (skiable + drop + lakes), `safe` (drop + forest). Chosen: first-tracks 54 (64 gentle: skiable 0.69, 3 lakes, not the tutorial seed 61), family-valley 90 (128 gentle: skiable 0.72, 120 piste tiles), powder-dreams 153 (128 peaks: drop 1.00, relief 54), summer-escape 80 (128 lakeland: 6 lakes, forest 0.53), alpine-giant 46 (256: of the top candidates 173 / 77 / 179 / 67 the bot only did well on 46: the others had 7-15 hospitalisations), safe-slopes 97 (128 peaks: forest 0.43, 3 lakes). All candidates build the full chain without a failure.

## Calibration with the bot

`src/game/bot.ts` takes a **policy** per scenario (`src/game/botPolicies.ts`, chosen from `sim.config.scenario`): family-valley builds playgrounds, kids' grounds and apartments first and runs the families campaign; powder-dreams builds 10 cannons in the opening plus reservoirs; summer-escape paints hiking and biking trails along every lift line and builds the Alpine Farm and Adventure Park first; safe-slopes builds the Ranger Station and more first-aid huts first; alpine-giant has a bigger wish list; first-tracks is the default bot. Calibration: `npx vite-node scripts/analysis/scenarioCalibrate.ts [id] [--probe] [--days=N] [SEED=n]` prints the objective values every 15 days (`--probe` adds a never-met objective so the numbers keep updating after the scenario ended).

The bot is a *floor* (docs/balance.md). Thresholds are set so the bot reaches **bronze** and never silver / gold except where noted (silver / gold need clever play: more lifts, pricing, marketing, safety management):

| scenario | bot result (Normal, policy) | what the bot reached |
|---|---|---|
| first-tracks | **won, bronze**, score 130, day 180 (deadline) | 2,683 guests, 4.5 stars, ski school, best month about $23k; misses 3,000 guests (silver needs 140 points) |
| family-valley | **won, bronze**, score 120, day 360 | 4,350 family guests, 4 stars, family happiness 84 %; misses 6,000 families and $120k profit |
| powder-dreams | **won, bronze**, score 130, day 180 | lifts open 76 days (10 cannons), 3,064 guests, groomed 76 nights; misses 100 open days and 4,000 guests |
| summer-escape | **won, bronze**, score 105, day 90 | 29 trail tiles, farm, 487 summer guests, 4.5 stars; no trail in the top third, misses 800 summer guests |
| alpine-giant | **won, bronze**, score 100, day 540 | 11.3k guests, $46k profit over 12 months, bank repaid by month 14, 4 stars; misses 18,000 guests and $100k |
| safe-slopes | **won, bronze**, score 100, day 180 | 3 first-aid huts + patrol + rangers, 27 incidents (cap 60), 4 hospitalised (the bonus needs fewer than 3) |

Human-hard: the *top third* trails (summer-escape) and *nobody in hospital* (safe-slopes) need deliberate play; the gold of every scenario needs two of its bonus objectives.

`tests/game/scenarioBots.test.ts`: 30-day smoke for all six (every run), the bot reaches at least bronze and not gold on First Tracks and Family Valley (every run, ~10 s), the full sweep under `BALANCE=1`.

## How to add a scenario (developer workflow)

1. Pick a concept, then scan seeds: `SCAN_SIZE=... SCAN_PRESET=... SCAN_FOCUS=... npx vite-node scripts/analysis/scenarioSeedScan.ts`; choose a seed whose chain has no failures.
2. Copy a JSON file in `src/config/scenarios/`, set `id` (= the file name), seed, objectives, deadline, medals; add it to `src/config/scenarios/index.ts` (list, in picker order).
3. `npm test -- tests/sim/scenario.test.ts`: the validator names every problem with its path.
4. Calibrate: `npx vite-node scripts/analysis/scenarioCalibrate.ts <id> --probe` and set the thresholds; add a policy in `botPolicies.ts` if the concept needs one.
5. Update the table above and `tests/sim/scenario.test.ts` (the list of ids).

## Screenshots

![Scenario picker](img/scenarios-picker.webp)
![In-game scenario card](img/scenarios-card.webp)
![Win dialog](img/scenarios-win.webp)
![Lose dialog](img/scenarios-lose.webp)

`.weave/shots/`: `scen-menu-1280` (main menu with the Scenarios button), `scen-picker`, `scen-picker-1000`, `scen-card` (in-game card), `scen-card-1000`, `scen-card-1920`, `scen-win`, `scen-lose`. The win / lose shots use the debug hook `__slope.scenario.forceResult('won' | 'lost')`.

## 0.14.1 all-scenario check (budget bot)

`npx vite-node scripts/analysis/scenarioBudget.ts <all ids>` (the budget bot with each scenario's policy / script, real start money; no scenario file changed except the Lakeside start cash above):

| scenario | start | min cash | required done | margin | result | final cash |
|---|---|---|---|---|---|---|
| first-tracks | $150k | $89k | day 18 / 180 | 90 % | bronze | $285k |
| family-valley | $150k | $75k | not complete (bot) | - | lost (time) | $401k |
| powder-dreams | $150k | $72k | not complete (bot) | - | lost (time) | $251k |
| summer-escape | $150k | $118k | day 46 / 90 | 49 % | bronze | $196k |
| alpine-giant | $650k | $155k | day 457 / 540 | 15 % | bronze | $731k |
| safe-slopes | $150k | $67k | day 28 / 180 | 84 % | bronze | $223k |
| race-town | $90k | $9.9k | day 35 / 360 | 90 % | bronze | $295k |
| freestyle-valley | $70k | $9.6k ($-13.8k net of the one loan) | day 42 / 360 | 88 % | bronze | $194k |
| wellness-retreat | $120k | $19k | day 100 / 360 | 72 % | bronze | $369k |
| second-chance-peak | $15k | $4.6k | day 221 / 360 | 39 % | bronze | $105k |
| lakeside-summer | $145k | $74k | day 52 / 60 | 13 % | bronze | $99k |

Findings (nothing else changed, goldens untouched):
* **Family Valley and Powder Dreams "not complete" is a bot artefact, not a hard scenario**: with the `respectBudget` opening the policy's own buildings are not placed ("cannot place playground / kidsGround", no cannon field), although min cash stays above $70k. The older $5M bot wins both (silver 150 and bronze 130, required sets on day 62 / 49). Making the budget opening place those buildings is a bot task for later (a first attempt with a `budgetOpening` list could not place them, reverted).
* **Easy on paper** (bot margin 84-90 %, lots of idle cash): first-tracks (the tutorial-level scenario, by design), safe-slopes, race-town, freestyle-valley. These are scripted players that book everything at once; a person is slower and the playtests (2026-12-03) found them fine. Left alone.
* Alpine Giant ends with $731k idle on a $650k start; margin 15 % is tight on time, loose on money; left alone.

## 0.14.2 fairer scenarios (budget bot)

**Bot root cause (Family Valley / Powder Dreams "not complete").** The `respectBudget` opening builds the first lift, its piste and `BUDGET_OPENING` services with `skipCore`, which skips the full starter's ski school, reservoir and cannons. Family Valley's playground and kids' ground `requires` the Ski School (so `bot.build` failed on every monthly try, and the school objective was never met), and nothing in the budget bot ever placed a reservoir or a snow cannon for Powder Dreams. It was not the placement search, the access or the footprint (`bot.build('playground')` works as soon as a school stands). Fix: the policies' `budgetOpening` now names them (`skiSchoolHQ` for Family Valley; `reservoir` + `snowCannon` for Powder Dreams, placed like the starter by `Bot.budgetSnowmaking`). Default opening and the goldens are untouched (tests/game/scenarioBots.test.ts "0.14.2").

**Nudges** (target: budget bot bronze, 15-40 % of the deadline left, cash > 0, no gold; the $5M bot still wins every one, bronze):

| scenario | change | before (margin / final cash) | after (margin / min cash / final cash) | $5M bot |
|---|---|---|---|---|
| first-tracks | none (beginner) | day 18 / 180, 90 % / $285k | unchanged | - |
| family-valley | 3,500 family guests (was 1,500); silver floor 160 (was 140) | not complete (bot) / $401k | day 230 / 360, 36 % / $76k / $421k, bronze | day 225, 38 %, bronze |
| powder-dreams | 2,500 guests (was 1,200), 55 open days (was 45) | not complete (bot) / $251k | day 134 / 180, 26 % / $56k / $234k, bronze | day 109, 39 %, bronze |
| safe-slopes | 2,700 guests (was 1,000) | day 28 / 180, 84 % / $223k | day 119 / 180, 34 % / $67k / $223k, bronze | day 88, 51 %, bronze |
| race-town | 16 club race days (was 4) | day 35 / 360, 90 % / $295k | day 238 / 360, 34 % / $9.9k / $295k, bronze | day 231, 36 %, bronze |
| freestyle-valley | 16 Park Jam days (was 6); optional 24 (was 12) | day 42 / 360, 88 % / $194k | day 231 / 360, 36 % / $9.6k / $194k, bronze | day 231, 36 %, bronze |
| alpine-giant | start cash $150k (was $250k), starting debt $300k (was $400k) | day 457 / 540, 15 % / $731k | day 457 / 540, 15 % / $90k / $631k, bronze | day 390, 28 %, bronze |

Unchanged and not in the table: summer-escape (49 %), wellness-retreat (72 %, left alone), second-chance-peak (39 %), lakeside-summer (13 %). Alpine Giant's time margin was already in range; the idle cash is what was trimmed ($450k in total instead of $650k, loans repaid early). The reachability tests (`tests/game/scenarioBots.test.ts`) now run the budget bot on eight scenarios (>= 15 % of the deadline left, cash >= 0, win, no silver). Goldens: none moved (the scenario files and the budget bot are not part of any golden).

