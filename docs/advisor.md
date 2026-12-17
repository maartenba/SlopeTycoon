# Advisor: Ranger Rudi's "What should I do next?" (M5.1)

`src/sim/advisor/{Advisor,rules,strings}.ts`, UI in `src/ui/components/StAssistant.ts` (Advice mode), save module `advisor`.

* **Voice (D4)**: plain, factual warnings. Rudi only adds a short friendly line on positive notes (nothing-to-do state, "close to a goal"). All strings live in `strings.ts`.
* **Evaluation**: EVERY rule runs every in-game hour (`time:hour`) and at `day:changed`. Pure reads of `Sim`; nothing is ever built or spent. A rule that stops firing is dropped at once (rules are state-based and carry their own keep thresholds); only a rule created with `instant = false` keeps the 2-evaluation hold, and an hourly evaluation after any building/path/piste/lift/loan/campaign/weather change never holds.
* **Hysteresis**: a firing rule is live at once; while live it uses its looser *keep* threshold (e.g. queue: enter > 20 ticks, keep > 12). The shown set is sticky (x1.15).
* **Ranking**: severity (info 1 / warn 2 / urgent 3) x rule impact (1..3) x recency (up to x1.5 for 3 days), ties by id. Top 3 shown, the badge counts all live advice.
* **Show me**: camera focus + the ping marker ring (`goTo` in main.ts). **Dismiss**: snoozes that advice for 30 in-game days (`advisor` save module: `{ snooze: [[id, absoluteDay]], dismissed }`; old saves load with nothing snoozed).
* **State, not tile**: advice is satisfied by the STATE of the resort, never by the suggested site (`action.site`/`target` are only a hint). A building of the right type that works (active) anywhere clears the rule; one that was placed but is inactive turns the advice into a specific one about the real building (`TEXT.notWorking`: names it, its coordinates, the sim's reason and, for road access, the nearest road end), with 'Show me' focusing that building. Rules about a missing building (`grooming.none`, `patrol.none`, `school.none`, `arrival.parking`, `storm.signs`) are `instant`: no 2-evaluation hold. Any building/road/lift change marks the advisor dirty and the next hourly evaluation runs every rule.
* **Placement honesty**: a rule that suggests a building asks `RuleCtx.site`, which uses `tutorial/suggest.findSite/findAlongPiste` (real `validatePlacement`, docs/placement-rules.md) and re-validates the cached site on every evaluation; with no valid site only the building type is named.
* **UI**: an SVG-icon `Advice (n)` badge beside the avatar (Ranger Rudi: flat-vector park ranger bust, `src/ui/components/rudiAvatar.ts`, expressions idle/point/cheer/worried/think/wave, ~2.7 kB inline SVG, blink + bob unless reduced motion; sheet at `/?uikit=rudi`; bottom-left, zone `left-assist`) opens a 340 px wide card showing the full advice text (max-height, the list scrolls). Hidden and paused while the tutorial runs.

| Rule | Cadence | Notes |
|---|---|---|
| `queue.long` | hourly | worst open lift, target = its bottom station |
| `lift.idle` | daily | open lift with almost no riders while others are used |
| `grooming.none` / `grooming.gap` / `piste.icy` | daily | groomer garage, snowcat outpost near the uncovered piste, icy share |
| `patrol.none` / `aid.gap` | daily | no patrol hub (0.13.1: a scenario whose objective asks for a Patrol Hub shows it from day one, before the first guests); piste share outside patrol and first-aid cover |
| `bear.threat` | daily | awake bear, no ranger station |
| `storm.signs` | hourly | storm, no warning sign |
| `school.none` | daily | many families, no ski school |
| `rental.boards` | hourly | 3+ guests turned away today for lack of rental skis / boards (1 keeps it up); Show me opens the Rental, Build suggests another (`docs/rental.md`) |
| `arrival.parking` | daily | lodge but no parking / rail / shuttle / altiport |
| `cash.debt` / `cash.runway` | hourly | in debt (lists loan / price / rest-lifts options); cash under ~5 days of upkeep |
| `cash.tips` | hourly | first two years, cash between $0 and ~$6k: build order, Starter loan, price check (docs/money-tips.md) |
| `price.fair` | daily | day pass far from fair value (0.13.1: starts at 1.3x the market, kept down to 1.2x; impact 3; a scenario with lifts shows it before the first guests, so Second Chance Peak's 1.5x start hears it on day one) |
| `marketing.ready` | daily | a campaign meets its prerequisites, none run yet |
| `cash.summerBuffer` | hourly | last 20 days of spring and cash < 30 days of upkeep: amount to save, summer attractions, rest lifts; `cash.debt` also mentions the open support loan |
| `snow.gaps` | hourly | winter, reservoir present, >= 24 piste tiles in pipe range but out of every cannon's reach: place a cannon (valid site) |
| `season.winter` / `season.summer` | daily | 30 days ahead: reservoir / cannons; bike or hike trails |
| `piste.disconnected` / `building.inactive` | daily | structure problems |
| `lift.service` | hourly | last weeks of autumn with a lift overdue for its yearly service (state overdue / critical); names the lift, closure days and total cost |
| `lift.worn` | daily | condition under 45 %; suggests a workshop when missing |
| `rating.lowest` | daily | weakest rating component (reuses the Rating hint) |
| `goal.next` | daily | the current goal's next step (does not duplicate the Goals card) |

## Audit rules (tests/sim/advisorScenarios.test.ts)

Every rule has a scenario: it fires, and 2-3 different valid fixes each clear it at the next hourly tick; incomplete fixes give specific advice; every proposed `action.site` passes `validatePlacement` and, for road/path types, has a routable link (20 seeds x 3 sizes).
* One root cause, one advice: `piste.icy` is silent without any grooming (`grooming.none` says it); `building.inactive` skips buildings another live rule already names (or whose prerequisite does); `rating.lowest` skips good-news hints (`POSITIVE_HINTS`) and the safety/value areas while patrol/bear/price advice is live; `goal.next` skips a goal whose building advice is live.
* Remote types (access `none`: first aid, snowcat outpost, cannon, sign, helipad, reservoir) never get road/footpath advice; a connection problem names the type's own requirement (`Needs a road next to it` / `Needs a footpath or road next to it`).
* Grooming coverage comes from outposts only (a garage alone covers nothing): `grooming.none` says to build the garage AND an outpost.
* `queue.long` ignores closed lifts; `lift.idle` needs other lifts to be busy (nothing is "barely used" at night); `cash.*` follow the cash, not the midnight finance flag.

## 0.2.2 additions
| Rule | Cadence | Fires when |
|---|---|---|
| `piste.icy` | daily | now names the worst **run** ("Black Run 2 is icy") with a map target (docs/runs.md) |
| `crossing.waits` | daily | guests spent a lot of time waiting at a footpath level crossing yesterday: suggest the footbridge over rail (docs/crossings.md); Show me = that crossing |
| `hikers.hungry` | daily | decaying share of hiker / biker departures that ended hungry is high: add a hut / cafe near the trails (docs/hiking.md) |
| `farm.almabtrieb` | daily | no Alpine Farm in autumn (suggest one) or 3 days before the Almabtrieb ("Show me" = base station) |
| `snow.mode` | hourly | cannons burn while the snowline is above the pistes (suggest Auto / Off) or Auto is waiting for cold |
| `lift.service` | hourly | a lift is overdue for its annual service (Operations > Maintenance) |
| `energy.green` | daily | energy is the weakest sustainability part: suggests a Solar Array (docs/energy.md) |

## M7.2 additions: tips for the optional extras (owner decision)
The Helipad, the Tree Nursery, the Recycling & Compost Centre and the other generators were "optional extras" without a Rudi touchpoint (`OPTIONAL_EXTRAS` in `scripts/analysis/contractLib.ts`). They now have restrained rules. Common rules: info severity, impact 1-2, **no build action** (Show me opens the Buildings drawer on the item), never for a locked item (`progression.locked`), silent once the building is placed (a placed but idle one is `building.inactive`'s business), enter / keep hysteresis, dismissible and snoozed like every advice.

| Rule | Cadence | Fires when |
|---|---|---|
| `heli.rescue` | hourly | no Helipad, a Patrol Hub stands, the Helipad is unlocked (level 4), at least 8 incidents so far and one is open now, and (>= 2 cases resolved late (`severe`) or the mean response time >= 12 ticks); keep at 1 / 10 / 6 incidents. A healthy default-bot resort sits at mean 3-6 ticks, severe 0, so it stays quiet |
| `trees.nursery` | hourly | no Tree Nursery, the net felled-minus-planted share of the original forest is above the free allowance (3 % + 1 point; keep 70 % of the allowance) and the **trees** part is the weakest sustainability part |
| `eco.recycling` | hourly | sustainability is the weakest rating component (< 65, keep 72), a rate is measurable, no Recycling Centre, and none of `energy.green`, `energy.more`, `trees.nursery`, `eco.centre` fires (one root cause at a time) |
| `energy.more` | hourly | a first generator stands (so `energy.green` is silent), energy is the weakest sustainability part below 0.5 (keep 0.6), and yesterday's offset is under 85 % of its cap (`ENERGY.maxOffsetShare` x demand): nothing is suggested when more power would be wasted. Show me opens the first unlocked of Wind Turbine, Small Hydro, Solar Plant, Biomass Heating |
| `tourist.office` | hourly | M7.4: a Base Lodge, 15 guests (keep 10), 2 stars, no Tourist Office, the building unlocked (level 2) and cash for it (+$2,000, keep +$1,000): 'A Tourist Office would bring a few more guests' (+6 % arrivals); Show me opens the Buildings drawer |
| `carnival.available` | daily | M7.4: 15 guests (keep 10), the Carnival's prerequisites met (level 3, 2.5 stars, a Base Lodge, a village street), cash for it, nothing booked and the next start within 40 days (keep 50): 'Carnival in late February: book it in the Events panel?'; Show me opens the Marketing drawer |
| `food.surplus` | hourly | winter, three or more dining places (cafe, lodge, mountain hut), and the least-used cafe / hut (age >= 20 days, keep 15) serves under 10 % of its seats per day (moving average of ~10 days, `AttractionStats.recent`; keep 14 %). The lodge counts but is never judged (120 seats). Show me = that building. Calibrated on the sandbox: the untouched starter resort stays quiet, a resort with two extra cafes hears it after 20 days |

Left as optional extras on purpose (no rule would be more than nagging): Chalet (the generic "guests have no bed" rule teaches lodging), Fishing Pier, Treehouse, Climbing Crag, Canyoning Base, Coffee Stand.

## 0.12.1: quiet Rudi, working 'Show me'
Owner report 2026-12-15 ('very busy, Show me not working'). `npm run analysis:rudi` (`scripts/analysis/rudiLog.ts`) plays bots headless and counts the messages that ENTER the card per in-game day and per rule, and lists every advice whose 'Show me' cannot work.
- Before: 2.81 messages a day over 45 winter days (12 games: 64 / 128 maps, seeds 61 / 5 / 7, plain + all-content bots), 2.09 over 120 days. Top spammers: chapel.suggest, bear.threat, goal.next, night.lit, schirmbar.suggest (rules fire and stop as money, guest count or a bear cross a threshold; new advice also outranked the shown one for 3 days). After: 0.61 and 0.56 a day.
- **Re-fire cooldown** (`REFIRE_DAYS`, `Rule.refireDays`): a rule that stopped firing may not come live again for 3 days (info) / 1.5 days (warn) / the rule's own value (`bear.threat` 6); urgent is never delayed; a player change (`changed`) bypasses it; `reset()` / load forget it (not saved).
- **One suggestion at a time** (`SUGGESTION_IDS`, `Advisor.visible()`): the optional extras (buildings, tours, campaigns, events, eco) share one slot on the card and in the badge; the one on the card keeps its place. `ranked()` still holds everything so 'Show me' finds it.
- **Show me**: `Advisor.sanitise` clamps a target to the map (bears at the edge had x = 64) and gives a build advice with no site a panel (`farm.almabtrieb` had neither: 'Nothing to look at yet'); `goTo` cancels guest 'Follow' (which re-centred on the guest and undid the move) and toasts when the map camera is frozen (ride-along, walk, photo view). Tests: `tests/sim/advisorQuiet.test.ts`.
