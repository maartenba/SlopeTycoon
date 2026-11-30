# Economy + rules audit (M7.1, 0.3.1)

One consistency pass over every building, lift, campaign and guest type: a contract test that fails when a row is incomplete, an audit of the access / placement rules against the docs and the guide, a per-building ROI sandbox, bot variants that build all content, difficulty targets, and a short fix list with reasons. Everything below is reproducible with the commands in each section.

| What | Command | Where |
|---|---|---|
| Building contract (92 rows) | `npm run analysis:contract` (prints the gaps), `npx vitest run tests/repo/buildingContract.test.ts` | `scripts/analysis/contractLib.ts` |
| Access / placement table | `npm run docs:rules` (rewrites the block in [placement-rules.md](placement-rules.md)), `tests/repo/rulesTable.test.ts` | `scripts/analysis/rulesTable.ts` |
| Per-building ROI | `npm run analysis:roi [-- --only a,b --quick 1]` (~17 min, writes the table below and `.weave/analysis/roi.json`) | `scripts/analysis/buildingRoi.ts` |
| Difficulty targets | `npm run analysis:difficulty`, `npm run test:balance` | `scripts/analysis/difficultyTargets.ts`, `tests/game/balance.test.ts` |
| Content bot | `new Bot(sim, { content: 'all' })` | `src/game/bot.ts` |

## 1. Building contract (Task 7.1.1)

`runContract()` checks every `BUILDINGS` row (60), every lift (12), every campaign (15) and every shipped guest type (6) in about 1.2 s, and the test prints the full table of problems when anything fails. Per building: icon, name, description / tooltip, a mesh that builds non-empty within the triangle budget, a `buildingHeights.ts` entry, price > 0, upkeep >= 0, an **explicit unlock decision** (a row in `UNLOCKS` **or** an entry with a reason in the new `ALWAYS_AVAILABLE`, never both, never neither), an access reason that reads correctly (`isAccessReason`), the info card (Cost / Upkeep / rules), a **guide mention by name** (`site/guide/*.md` plus the generated tables, the new generated *Building reference* excluded so it cannot hide a gap), an advisor / goal / tutorial / campaign / scenario touchpoint (or an `OPTIONAL_EXTRAS` entry with a reason), a **successful placement** on a suitable site of a sandbox map (real `validatePlacement`, prerequisites placed first, terrain-bound buildings fall back to the river / rock / forest maps) and **demolition with the 50 % refund**. Lifts: icon, description, price, unlock decision, station access, guide mention. Campaigns: icon, blurb, price, unlock decision, prerequisites, guide mention. Guest types: guide mention, look hooks, required buildings exist.

**Gaps found on the first run (17 rows) and what was done** (`KNOWN_GAPS` in the test is empty):

| Gap | Rows | Fix |
|---|---|---|
| No icon and no description in the Buildings drawer | Mountain Hut, Après-Ski Bar | icons 🏔️ 🍻 and descriptions added (`ui/buildInfo.ts`) |
| Not mentioned in the player guide | Ice Rink, Shuttle Bus Depot | the Buildings page now lists all seven drawer tabs with every building in its real tab (the old list named tabs that do not exist) and explains the depot |
| No unlock decision recorded | all 44 ungated buildings, 5 lifts, 15 campaigns | `ALWAYS_AVAILABLE` in `config/unlocks.ts`, each with a reason (starter chain / needed by a goal or advisor rule / self-limiting extra / green starter / campaign prerequisites act as the gate) |
| No advisor / goal / tutorial touchpoint | Chalet, Helipad, Solar Plant, Wind Turbine, Small Hydro, Biomass Heating, Tree Nursery, Recycling Centre, Fishing Pier, Treehouse, Climbing Crag, Canyoning Base, Coffee Stand | deliberate: optional extras nothing requires (the unlock table says "no goal or Advisor rule needs it" for most of them). Listed in `OPTIONAL_EXTRAS` with a reason; the test fails if a new building has neither a touchpoint nor an entry |
| No valid site on the default sandbox map | Canyoning Base (needs a steep stream with rock walls) | the contract falls back to the 128 / seeds 5, 1, 4 maps (which have gorges); not a game bug |

Not a gap but worth knowing: **Helipad** and the energy extras had no Advisor suggestion at all in 0.3.1; M7.2 added `heli.rescue`, `trees.nursery`, `eco.recycling` and `energy.more` (they left `OPTIONAL_EXTRAS`).

## 2. Access / placement rule audit (Task 7.1.2)

The table of every building's `access` + `altAccess`, `pisteRule`, slope, auto-flatten, water, rock, `maxCount`, season and extra site rules is now **generated** from config into [placement-rules.md](placement-rules.md) (it listed 36 of 60 buildings by hand, and several lines were stale). `tests/repo/rulesTable.test.ts` fails when the block is stale, when any reason does not read as `Needs a ... next to it`, when a `path` row does not also name the road (a road always counts as a footpath), and when a ghost tip names an access the rule does not accept.

**Contradictions found and fixed**

| # | Contradiction | Fix |
|---|---|---|
| 1 | The same rule was worded in two orders: 'Needs a road or footpath next to it' (Après-Ski Bar, Solar Plant, Recycling Centre, Eco Centre, Quad Base, Rafting Base, Sleigh Stable) vs 'Needs a footpath or road next to it' (the rest), and 'road, footpath or hiking trail' (Ranger Station, Snowscooter Base) vs 'footpath, road or hiking trail' | one canonical order everywhere: **footpath, road, rail line, hiking trail, piste** (`accessReason`); three tests re-pinned |
| 2 | The info card said 'Needs footpath access' / 'Must be adjacent to a piste' (no road, different words) while the ghost, inspector and Advisor said 'Needs a footpath, road or piste next to it' | `describeRules` uses `accessReason`: one sentence in every surface |
| 3 | `docs/placement-rules.md`: hand table with 36 rows, 'min/maxAltitude: no catalog entry sets one yet' (the Wind Turbine does), 'allowRock: huts, cannon, sign only' (also toilets, viewpoint, coffee stand, tackle hut, wind turbine, small hydro), 'maxCount: Base Lodge, Train Station, Altiport' (also the Eco Centre) | generated table + the three lines corrected |
| 4 | Guide *Building* page: tabs 'Core, Services, Lodging, Kids, Safety, Operations, Snow, Water, Energy, Recreation, Transport' (the drawer has seven different tabs) | rewritten from the real tabs, every building in its tab |
| 5 | Guide access paragraph: 'a café and the stunt park also accept a piste edge' / 'the Mountain Hut, Ranger Station, Adventure Park and Alpine Farm accept [a trail]' (13 more rows accept a piste edge or trail: Magic Carpet, Toilets, Coffee Stand, Viewpoint, Campground, Tackle Hut, Treehouse, Crag, Canyoning Base, Snowshoe Hut, Snowscooter Base ...) | the paragraph states the rule once, and a generated **Building reference** table (`{{gen:buildings}}`: price, upkeep, what connects it, piste rule, season, unlock) lists every row |
| 6 | Guide: Campground 'needs a footpath or hiking trail', Eco Centre 'road or footpath' | 'footpath, road or hiking trail' / 'footpath or road' |

**Checked and consistent (no change):** hotels stay **road only** (the NEW-c decision keeps shops, chalets and apartments on a footpath **or** a road); the Train Station is `rail+path` and stands on the end of the rail stub; the +25 % remote-supply upkeep applies to every row that accepts a trail or a piste edge when it is supplied on foot only (the guide now says so for all rows); Show me / tutorial strings (`src/tutorial/strings.ts`) only name accesses the rules accept; ghost `placeTip`s are tested against the rule.

## 3. Per-building ROI sandbox (Task 7.1.3)

Method: the sandbox starter resort (`createSim` defaults, nothing opted out), one full year of 180 days from 1 December, once as the baseline and once with the building added on day 0 near the village (real placement rules, connected by road or footpath like the Bot does; a candidate site is tried until the building is **active**), up to five seeds (64 / 61, 5, 7, 23, 42; 128 / 1, 4, 6 for the terrain-bound ones). Net = income minus expenses (construction excluded) against the baseline; capex = price + levelling + the link. Because adding any building reshuffles the Rng streams the guest stream is chaotic, so **±** is the standard error of the mean over the seeds and anything below about 2 × ± is noise. **Reading the table:** it is the *marginal* value of one more building in a resort that already has the basics. Saturated services (a second café, a restaurant, a patrol hub, a second groomer garage) show no gain by design: food demand and safety needs are finite. Summer buildings are measured in a resort without hiking / MTB trails, so their numbers are lower bounds.

<!-- gen:roi -->
Year = 180 days from 1 December in the sandbox starter resort (all defaults on), averaged over up to 5 seeds where the building can be placed and connected; **±** is one standard error of that mean (the guest stream is chaotic: a change of less than ~2 × ± is noise).

| Building | Role | Seeds | Capex | Upkeep/day | Income Δ/yr | Expense Δ/yr | **Net Δ/yr** | Payback (days) | Happiness Δ | Stars Δ | Flags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Apartment | lodging | 5 | $9,000 | $30 | $29,347 | $5,962 | **$23,385** ±$5,459 | 69 | +0.014 | +0.02 | – |
| Chalet | lodging | 5 | $5,000 | $20 | $23,769 | $4,126 | **$19,643** ±$2,439 | 46 | +0.027 | -0.01 | – |
| Adventure Park | summerFun | 5 | $9,318 | $25 | $22,276 | $3,852 | **$18,424** ±$1,863 | 91 | -0.004 | -0.07 | – |
| Small Hotel | lodging | 5 | $24,052 | $55 | $30,817 | $13,130 | **$17,687** ±$7,059 | 245 | +0.02 | -0.02 | – |
| Luxury Hotel | lodging | 5 | $48,384 | $90 | $37,067 | $23,614 | **$13,453** ±$2,859 | 647 | +0.006 | -0.04 | slow payback (> 3 years) |
| Stunt Park | winterFun | 5 | $9,072 | $25 | $11,817 | $906 | **$10,911** ±$1,564 | 150 | +0.014 | +0.02 | – |
| Snowscooter Base | winterFun | 5 | $9,000 | $30 | $12,231 | $4,361 | **$7,870** ±$3,320 | 206 | +0.011 | -0.03 | – |
| Quad Base | summerFun | 5 | $6,500 | $25 | $12,614 | $5,062 | **$7,552** ±$1,466 | 155 | +0.023 | +0.03 | – |
| Tourist Office | - | 5 | $3,500 | $12 | $8,228 | $3,149 | **$5,079** ±$3,419 | 124 | +0 | -0.01 | – |
| Climbing Crag | summerFun | 5 | $4,500 | $14 | $5,919 | $2,202 | **$3,717** ±$5,715 | 218 | -0.003 | -0.15 | – |
| Solar Plant | energy | 5 | $16,000 | $4 | $298 | -$3,131 | **$3,428** ±$3,929 | 840 | +0.016 | +0.07 | slow payback (> 3 years) |
| Rental | - | 5 | $3,000 | $15 | $8,541 | $6,033 | **$2,508** ±$1,999 | 215 | +0.025 | -0.01 | – |
| Solar Array | energy | 5 | $6,500 | $2 | $1,078 | -$1,302 | **$2,379** ±$2,883 | 492 | -0.023 | +0.06 | – |
| Boat Rental | summerFun | 5 | $2,500 | $10 | $3,761 | $1,485 | **$2,276** ±$4,851 | 198 | -0.012 | -0.01 | – |
| Beach | summerFun | 5 | $3,174 | $8 | $1,993 | $613 | **$1,381** ±$2,766 | 414 | +0.048 | -0.02 | – |
| Petting Zoo | summerFun | 5 | $3,000 | $10 | $4,099 | $2,777 | **$1,321** ±$3,109 | 409 | +0.038 | -0.01 | – |
| Shop | - | 5 | $2,000 | $10 | $4,274 | $3,195 | **$1,079** ±$2,208 | 333 | +0.031 | +0.01 | – |
| Heated Terrace | food | 5 | $3,500 | $14 | $1,667 | $911 | **$756** ±$2,423 | 834 | +0.042 | +0.02 | slow payback (> 3 years) |
| Snowmaking Cannon | cost centre | 5 | $800 | $5 | $1,629 | $881 | **$749** ±$2,088 | 192 | -0.019 | -0.03 | – |
| Biomass Heating | energy | 5 | $5,000 | $2 | -$222 | -$966 | **$743** ±$2,584 | 1211 | +0.011 | -0.02 | slow payback (> 3 years) |
| Schirmbar | - | 5 | $1,500 | $5 | $1,586 | $976 | **$610** ±$1,469 | 442 | +0.043 | -0.01 | – |
| First-Aid Hut | cost centre | 5 | $1,800 | $8 | $2,086 | $1,526 | **$560** ±$1,693 | 578 | +0.025 | -0.01 | – |
| Viewpoint | summerFun | 5 | $1,500 | $2 | $1,317 | $775 | **$542** ±$2,258 | 498 | +0.019 | +0 | – |
| Wind Turbine | energy | 5 | $10,000 | $3 | -$893 | -$1,367 | **$474** ±$2,250 | 3796 | +0.028 | -0.01 | slow payback (> 3 years) |
| Kids Ground | winterFun | 5 | $2,500 | $8 | $944 | $732 | **$212** ±$1,907 | 2121 | +0.032 | +0.03 | slow payback (> 3 years) |
| Landing Field | - | 5 | $1,500 | $3 | $778 | $678 | **$100** ±$3,435 | 2707 | +0.014 | +0 | slow payback (> 3 years) |
| Grass Strip | - | 5 | $6,000 | $10 | $1,966 | $1,935 | **$31** ±$2,269 | 35088 | +0.039 | -0.02 | slow payback (> 3 years) |
| Altiport | cost centre | 5 | $15,088 | $40 | $6,728 | $7,153 | **-$425** ±$2,345 | never | +0.013 | +0.05 | – |
| Alpine Farm | summerFun | 5 | $7,000 | $20 | $3,741 | $4,247 | **-$506** ±$3,616 | never | -0.009 | +0 | no measurable profit (within noise) |
| Sleigh Stable | winterFun | 5 | $5,500 | $12 | $1,308 | $1,845 | **-$537** ±$3,212 | never | +0.041 | -0.01 | no measurable profit (within noise) |
| Chapel | - | 5 | $4,200 | $8 | $1,326 | $2,200 | **-$873** ±$2,960 | never | +0.013 | -0.02 | no measurable profit (within noise) |
| Small Hydro | energy | 5 | $11,000 | $3 | -$4,169 | -$3,089 | **-$1,079** ±$2,955 | never | +0.013 | +0.03 | no measurable profit (within noise) |
| Après-Ski Bar | food | 5 | $7,000 | $24 | $6,481 | $7,665 | **-$1,184** ±$1,599 | never | -0.017 | -0.07 | no measurable profit (within noise) |
| Magic Carpet | - | 5 | $3,000 | $10 | -$387 | $1,065 | **-$1,451** ±$2,253 | never | +0.054 | -0.03 | no measurable profit (within noise) |
| Rafting Base | summerFun | 5 | $5,500 | $22 | $2,800 | $4,574 | **-$1,774** ±$2,510 | never | +0.014 | +0.02 | no measurable profit (within noise) |
| Recycling & Compost Centre | cost centre | 5 | $2,500 | $2 | -$1,329 | $466 | **-$1,795** ±$2,049 | never | +0.025 | +0.01 | – |
| Thermal Spa | - | 5 | $26,000 | $70 | $17,627 | $19,427 | **-$1,800** ±$1,546 | never | -0.033 | -0.02 | no measurable profit (within noise) |
| Tackle & Bait Hut | summerFun | 5 | $1,800 | $6 | -$919 | $1,475 | **-$2,394** ±$3,440 | never | +0.017 | -0.02 | no measurable profit (within noise) |
| Playground | summerFun | 5 | $1,800 | $6 | -$946 | $1,479 | **-$2,425** ±$1,757 | never | +0.016 | -0.02 | no measurable profit (within noise) |
| Warning Sign | cost centre | 5 | $100 | $0 | -$2,770 | -$335 | **-$2,435** ±$2,426 | never | +0.044 | -0.03 | – |
| Train Station | cost centre | 2 | $10,000 | $30 | $2,739 | $5,469 | **-$2,730** ±$1,422 | never | -0.018 | +0.02 | – |
| Tree Nursery | cost centre | 5 | $3,000 | $3 | -$2,455 | $276 | **-$2,731** ±$1,226 | never | +0.009 | -0.03 | – |
| Start Hut | - | 5 | $6,000 | $12 | -$352 | $2,406 | **-$2,759** ±$2,495 | never | -0.031 | -0.03 | no measurable profit (within noise) |
| Ticket Office | cost centre | 5 | $2,000 | $10 | -$782 | $2,082 | **-$2,864** ±$2,271 | never | -0.041 | -0.03 | – |
| Sled Rental | - | 5 | $4,200 | $14 | -$1,281 | $1,870 | **-$3,151** ±$2,545 | never | +0.03 | -0.01 | no measurable profit (within noise) |
| Launch Ramp | - | 5 | $3,500 | $8 | -$1,967 | $1,603 | **-$3,571** ±$3,572 | never | +0.028 | -0.02 | no measurable profit (within noise) |
| Coffee Stand | food | 5 | $1,200 | $4 | -$1,517 | $2,065 | **-$3,581** ±$1,306 | never | +0.005 | -0.01 | never profitable |
| Ski School HQ | - | 5 | $6,000 | $25 | -$773 | $2,830 | **-$3,603** ±$4,771 | never | +0.013 | +0 | no measurable profit (within noise) |
| Halfpipe | - | 5 | $12,000 | $22 | -$942 | $2,734 | **-$3,677** ±$3,588 | never | -0.033 | -0.02 | no measurable profit (within noise) |
| Bakery | - | 5 | $2,200 | $7 | -$1,160 | $2,664 | **-$3,823** ±$3,379 | never | +0.013 | -0.01 | no measurable profit (within noise) |
| Campground | lodging | 5 | $3,500 | $8 | -$1,937 | $2,043 | **-$3,980** ±$2,779 | never | +0.027 | +0 | no measurable profit (within noise) |
| Ice Rink | winterFun | 5 | $5,014 | $18 | -$1,732 | $2,263 | **-$3,995** ±$3,244 | never | -0.001 | -0.03 | no measurable profit (within noise) |
| Snowshoe Hut | winterFun | 5 | $2,800 | $10 | -$2,870 | $1,266 | **-$4,136** ±$2,507 | never | +0.031 | -0.01 | never profitable |
| Toilets | cost centre | 5 | $600 | $3 | -$2,944 | $1,538 | **-$4,482** ±$2,918 | never | +0.049 | -0.01 | – |
| Pizzeria | - | 5 | $4,800 | $16 | -$125 | $4,485 | **-$4,610** ±$2,909 | never | +0.048 | -0.02 | never profitable |
| Lift Maintenance Workshop | cost centre | 5 | $6,000 | $25 | -$1,992 | $3,224 | **-$5,216** ±$3,658 | never | +0.002 | -0.03 | – |
| Snowcat Outpost | cost centre | 5 | $3,000 | $12 | $1,585 | $7,146 | **-$5,561** ±$1,328 | never | +0.043 | -0.01 | – |
| Reservoir | cost centre | 5 | $7,000 | $15 | -$3,169 | $2,716 | **-$5,885** ±$1,761 | never | -0.036 | -0.01 | – |
| Mountain Hut | food | 5 | $3,500 | $14 | -$1,650 | $4,278 | **-$5,928** ±$3,383 | never | +0.029 | -0.02 | never profitable |
| Café | food | 5 | $2,500 | $12 | -$2,180 | $3,987 | **-$6,167** ±$2,041 | never | +0.01 | -0.02 | never profitable |
| Treehouse | summerFun | 5 | $2,500 | $4 | -$5,750 | $589 | **-$6,339** ±$2,924 | never | +0.021 | -0.04 | never profitable |
| Ranger Station | cost centre | 5 | $9,000 | $25 | -$364 | $6,115 | **-$6,479** ±$1,256 | never | -0.025 | -0.01 | – |
| Eco Centre | cost centre | 5 | $20,000 | $18 | -$3,528 | $3,636 | **-$7,164** ±$1,568 | never | -0.005 | -0.03 | – |
| Ski Patrol Hub | cost centre | 5 | $4,000 | $20 | -$2,153 | $5,147 | **-$7,300** ±$3,261 | never | -0.003 | -0.01 | – |
| Helipad | cost centre | 5 | $7,000 | $30 | -$2,014 | $5,286 | **-$7,300** ±$1,733 | never | -0.036 | -0.02 | – |
| Timing Hut | - | 5 | $14,000 | $30 | -$1,288 | $6,269 | **-$7,557** ±$1,902 | never | +0.03 | +0.03 | never profitable |
| Parking | cost centre | 5 | $3,052 | $8 | -$6,979 | $1,065 | **-$8,044** ±$2,627 | never | +0.019 | -0.01 | – |
| Shuttle Bus Depot | cost centre | 5 | $4,000 | $20 | -$5,343 | $3,102 | **-$8,445** ±$4,999 | never | +0.03 | -0.06 | – |
| Lodge/Restaurant | food | 5 | $6,000 | $30 | $251 | $9,396 | **-$9,145** ±$2,861 | never | +0.026 | +0.01 | never profitable; dominated by Heated Terrace |
| Canyoning Base | summerFun | 5 | $4,800 | $18 | -$6,169 | $4,243 | **-$10,411** ±$2,917 | never | +0.011 | -0.12 | never profitable; dominated by Playground; dominated by Boat Rental; dominated by Beach; dominated by Petting Zoo; dominated by Viewpoint; dominated by Climbing Crag |
| Alpine Coaster | - | 5 | $38,000 | $60 | $277 | $11,820 | **-$11,543** ±$2,263 | never | +0.02 | +0.02 | never profitable |
| Groomer Garage | cost centre | 5 | $5,000 | $20 | -$2,628 | $14,146 | **-$16,774** ±$1,442 | never | +0.031 | +0.02 | – |

No valid site on any ROI-sandbox map (measured in the contract suite instead): baseLodge, fishingPier, skydiveCentre.
<!-- /gen:roi -->

### Highlights of the table

- **Absurdly profitable (payback < 40 days, significantly):** none. Best: Adventure Park (74 days), Apartment (83), Chalet (50), Small Hotel (233 days), Boat Rental (95).
- **Dead buildings (found, fixed in section 5):** **Shop** earned about $50 a year (the souvenir stop scored 0.2 against 1.1+ for skiing), **Shuttle Bus Depot** cost $17k a year of income (bus passengers were all Solo / Budget / Adventure), **Après-Ski Bar** cannibalised restaurant income one-to-one ($17k moved from restaurants to bars) and lost $9k a year, **Wind Turbine** was dominated by the cheaper Solar Array.
- **Never profitable in the marginal sandbox, kept:** Café, Lodge / Restaurant, Mountain Hut (saturated food demand), Campground (cheap summer beds replace chalet nights when there are no hikers), Canyoning and Rafting Base (no summer crowd in this sandbox), Ice Rink, Coffee Stand, Snowshoe Hut, Treehouse, Playground, Tackle Hut (small, within noise). Intentional cost centres (patrol, first aid, helipad, ranger, workshop, snowcat outpost, reservoir, cannons, toilets, parking, ticket office, Eco Centre, groomer garage) are not flagged: they protect revenue and ratings.
- **Slow payback (> 3 years):** Luxury Hotel (546 days at $48k is fine for a VIP building), Solar Plant, Wind Turbine, Ski School HQ (it unlocks kids, schools and lessons; its own income is small), Alpine Farm, Climbing Crag, Beach.
- **Dominated:** Mountain Hut (by Heated Terrace), Rafting / Canyoning (by Boat Rental, Beach, Petting Zoo) only in a resort without summer trails.

## 4. Bot variants and difficulty targets (Task 7.1.4)

`Bot` option **`content: 'all'`** (default `false`: the default bot and its goldens are untouched). It paints the hiking + MTB trails like `summer`, and in every month in which the normal wish list built nothing it adds up to three more buildings from `CONTENT_WISHES` (every catalog building the normal wishes do not name, one of each, cheapest first; prerequisites first; unaffordable ones wait without blocking the rest; whole-map site search for lake shore / river / rock face / forest; the rail stub for the Train Station). `tests/game/balance.test.ts` (BALANCE=1) asserts on 128 / seed 1 that **all 60 building types stand after three years** and nobody is bankrupt, and on the 64 map that at least 50 types stand on Relaxed / Normal / Challenging without bankruptcy. A bot that builds everything is a stress test, not a target: it loses money in year 3 on 128 (the late hotels, altiport and Eco Centre are big capex) and dents year 2 on 64.

**Difficulty targets** (default career bot, respects the unlock gate, lifts left on; measured by `npm run analysis:difficulty`, asserted as bands in the balance suite):

| Difficulty | Year 1 | Year 2 | Year 3 | Summer per 15-day month | Lowest cash | Bankrupt |
|---|---|---|---|---|---|---|
| Relaxed | +15k .. +80k | +195k .. +235k | +185k .. +225k | +10k .. +14k | $124k .. $139k | 0 / 10 runs |
| Normal | -15k .. +50k | +135k .. +165k | +125k .. +160k | +5k .. +10k | $49k .. $64k | 0 / 10 |
| Challenging (0.3.1, before M7.2) | -22k .. +45k | +95k .. +145k | +100k .. +137k | +2k .. +7k | $12k .. $26k | 0 / 10 |
| **Challenging (M7.2, about 70 % of Normal)** | -26k .. +1k (64) | +97k .. +98k (64) | +95k .. +110k (64) | +3.6k .. +5.3k | $12k .. $22k | 0 / 3 (64) |

Bands in the test (about ±25 % around these): year 2 Relaxed 150k..280k, Normal 100k..215k, Challenging 70k..175k; every summer month positive on average; cash never below zero; no bankruptcy. A human-like bot (no summer attractions, lifts left on, reserve $2k) lands inside the same bands.

**Owner decision (M7.2): Challenging about 30 % tighter than Normal.** The bot's year-2 net on 64 (seeds 61 / 7 / 5, mean) was +121.1k on Challenging against +140.1k on Normal (86 %). New row (`config/balance.ts`): loan rate x1.2 -> **x1.4**, upkeep x1.15 -> **x1.2**, wages x1.15 (kept), arrivals x0.93 -> **x0.85**, price sensitivity x1.15 -> **x1.35**, start cash x0.75, incidents x1.4 and patience x0.8 (kept). Tuning runs (`scripts/analysis/difficultyTune.ts`, year-2 mean on 64): upkeep 1.25 / wages 1.2 / spawn 0.9 / sens 1.25 gave +108k, upkeep 1.3 / wages 1.25 / spawn 0.88 / sens 1.3 / loan 1.4 gave +98.6k on 64 but only +46.7k (37 % of Normal) on 256, because a fixed upkeep multiplier bites harder the more buildings a resort has; trading upkeep for arrivals and price sensitivity (which scale with income) gives a more even gap: 64 +97.8k (70 %), 128 +145.0k vs +200.9k (72 %), 256 +68.0k vs +127.2k (53 %), profitable in years 2 and 3 everywhere, summer months +3.5k .. +7.4k, no bankruptcy. The lowest cash on 256 is about -$100k for both Normal (-$63k) and Challenging, far above the -$150k foreclosure floor. A competent player (who reads Rudi, keeps summer cash and prices well) still profits; the Relaxed and Normal rows are untouched.

Bands in the balance suite after M7.2: Challenging year 1 -50k .. +40k, year 2 75k .. 125k, year 3 70k .. 140k (64, three seeds); a ratio test (year-2 Challenging / Normal between 0.6 and 0.8 on 64 and on 128); Challenging on 128 / 256 profitable in years 2 and 3 with positive summers and no bankruptcy.

## 5. Fix list (Task 7.1.5), each with a reason

| Change | Before -> after | Reason |
|---|---|---|
| **Shop** souvenir stop score `Decision.ts` 0.2 -> **0.45** | shop income ~$50 -> ~$5k a year; ROI net -$1.9k -> +$3.1k/yr, payback 117 days | a $2,000 building that earned nothing. 0.6 made it absurd ($23k/yr, 1.0 = $70k), 0.5 pushed the 64 / 61 bot to -7 % so **0.45** (the bot stays within ±5 %) |
| **Shuttle Bus Depot**: bus passengers drawn from the normal mix of the day (`Spawner.ts`) | income -$16.9k -> -$3.6k a year; net -$20.2k -> -$6.4k | the depot silently turned 15 % of arrivals into budget guests and cost a resort $17k of lodging and lessons for no benefit. It is still a cost centre (it makes the Train Station and Altiport reachable); the bot builds none |
| **Après-Ski Bar** price $10 -> **$18** (max 45), upkeep $28 -> **$24** (`prices.ts`, `buildings.ts`) | net -$9.3k -> +$1.6k..+$3.9k a year | the bar moved restaurant spend 1:1 into the bars line and cost $7.5k a year. Now it pays for itself and keeps its evening happiness |
| **Wind Turbine** rated output 2.4 -> **3.4** (`energy.ts`) | net -$2.8k -> +$2.0k a year | dominated by the Solar Array (more expensive, less output) |
| Guide, info cards, ghost text | see section 2 | consistency |
| Tests re-pinned | `rivals` green-bot energy margin 2.5 -> 4.5 points (75.2 vs 79.3), `Exploration` 128 / 1 pistes per guest 1.6 -> 1.5 | the changed guest stream moved the energy-per-guest facet / sat on the old bound: tree and habitat facets stay exact |

Left alone on purpose (documented, owner questions answered in section 6): saturated food and safety buildings, the energy extras (sustainability choices, payback 6-25 years by design) and summer buildings (need trails). Challenging was tightened in M7.2 (section 4); the extras got Rudi tips (section 6).

Goldens, bot-economy deltas and the re-record are in [balance.md](balance.md) "M7.1 re-record".

## 6. Questions for the owner: answered (M7.1 playtest, decisions applied in M7.2)

1. **Challenging** should be about 30 % tighter than Normal: done (section 4).
2. **Helipad and the energy extras** get Rudi tips: done (`heli.rescue`, `trees.nursery`, `eco.recycling`, `energy.more`; `docs/advisor.md` "M7.2 additions"). The Chalet, Fishing Pier, Treehouse, Climbing Crag, Canyoning Base and Coffee Stand remain optional extras (a rule would only nag).
3. **Campground** is fine as it is: no change.
4. **Food buildings**: audited (section 7); spamming loses money, nothing retuned, and Rudi now says so (`food.surplus`).

## 7. Food buildings (M7.2, owner question 4)

Worry: is "keep building cafes" a balanced exploit? Method (`npm run analysis:food`, `scripts/analysis/foodSaturation.ts`): the sandbox starter resort (all defaults on, 64 / seeds 61, 5, 7) runs one year (180 days from 1 December) with 0, 1, 2, 3, 5 and 8 EXTRA buildings of one food type, placed one by one with the real rules and connected like the Bot does. Net = income minus expenses without construction, mean of the three seeds. Two baselines: the starter resort as it is (a Base Lodge, a Lodge/Restaurant, a Cafe, a Heated Terrace), and the same resort with every extra food place removed (only the Base Lodge dines, 60 seats). The same numbers are asserted in the balance suite (`foodYear`).

**Net per year (k$) by number of extra buildings** (before = after: no tuning was needed)

| Extra buildings | Cafe ($2.5k, $12/day) | Mountain Hut ($3.5k, $14/day) | Lodge/Restaurant ($6k, $30/day) | Heated Terrace ($3.5k, $14/day) |
|---|---|---|---|---|
| **Starter resort as is** | | | | |
| 0 | +154.7 | +154.7 | +154.7 | +154.7 |
| 1 | +148.4 | +149.8 | +137.8 | +156.0 |
| 2 | +145.8 | +144.2 | +127.0 | +152.0 |
| 3 | +139.8 | +142.8 | +108.4 | +151.3 |
| 5 | +131.7 | +134.6 | +94.5 | +148.8 |
| 8 | +123.2 | +124.5 | +79.2 | +139.9 |
| **Only the Base Lodge dines (extras removed)** | | | | |
| 0 | +178.2 | +178.2 | +178.2 | +178.2 |
| 1 | +165.5 | +165.6 | +159.5 | +171.6 |
| 2 | +165.2 | +167.6 | +152.9 | +167.8 |
| 3 | +155.9 | +162.6 | +142.7 | +164.1 |
| 5 | +148.4 | +155.1 | +113.6 | +160.8 |
| 8 | +138.2 | +141.2 | +97.7 | +165.1 (noise) |

**Marginal per extra building** (net, between the sample points; income and expense in the script output): the income of the whole resort stays at about $241k-254k whatever the number of food places (a day's meals are shared: the first extra changes it by -$2k..-$10k from cannibalised snacks, later ones by +-$3k of noise), while each extra place adds its own upkeep and wages: Cafe +$3.0k..+$4.2k a year of expense, Mountain Hut +$2.8k..+$5.0k, Lodge/Restaurant +$5.5k..+$16.2k, Heated Terrace +$0.2k..+$2.3k. So the marginal net is **negative for every building from the first one** (Cafe -$0.3k..-$12.7k, Hut +$2.0k noise .. -$12.6k, Lodge -$5k..-$19k, Terrace -$1k..-$7k, its +$1.4k at eight places is noise) and never turns positive on average. The build cost ($2.5k..$6k, half refunded on demolition) comes on top. Eight cafes cost the resort about $31k a year (-20 %), eight lodges about $75k. Utilisation of the extras (served per day per seat, `--util 1`): the first extra cafe serves about 9 guests a day on 30 seats (30 %), the second about 5.5 (18 %), the third 4 (13 %), the fifth 2-3 (8 %), the eighth 1-2 (4 %).

**Verdict:** diminishing returns are not just flat, they are negative from the first extra place in the starter resort (a Base Lodge plus a Lodge / Restaurant and a Cafe already cover a 64 map's demand), and a player who spams food buildings loses money. Nothing encourages the spam, so no tuning was made (capacity share, queue effects, upkeep and demand cap are unchanged; goldens unmoved). Open design note, not a bug: because a Base Lodge covers the demand of a small resort, the first Cafe does not pay for itself either ("never profitable" in section 3), and a larger resort (256) was not swept; the owner's answer for 0.3.1 is that saturation is by design.

**Rudi says so**: `food.surplus` ("You have more food buildings than guests can use"; `docs/advisor.md`): winter, three or more dining places, and the least-used cafe / hut serves under 10 % of its seats a day (moving average of about 10 days, 20 days of age). In the sandbox the untouched starter stays quiet and a resort with two extra cafes hears it after 20 days. The balance suite asserts that 3 extra places earn less than none and 8 less than 3 (cafe, hut, lodge; mean of two seeds) while income moves by less than 6 %.

## M7.4 rows (docs/m74-buildings.md; `npm run analysis:roi -- --only pizzeria,bakery,touristOffice,grassStrip,landingField,launchRamp,lodge,cafe`, 5 seeds, 180 days)

| Building | Capex | Net / yr | Payback | Flag / reading |
|---|---|---|---|---|
| Tourist Office | $3,500 | **+$7,700** ±$3,154 | 82 days | the +6 % arrivals pay for it; not "absurd" (< 40 days) because the bot's resort is small; one per resort by `maxCount` |
| Pizzeria | $4,800 | -$1,139 ±$2,388 | never | within noise; clearly better than a Café (-$6,470) or a Lodge (-$8,837) in the same resorts, so it does not dominate the restaurants (food stays saturated: a 20-place family / budget venue) |
| Bakery | $2,200 | -$4,495 ±$2,188 | never | a food snack like the Café (never profitable in the marginal sandbox: it is a Facilities / happiness building, +0.03 happiness) |
| Grass Strip | $6,000 | +$675 | 1,601 days | infrastructure for the Skydive Centre, no income of its own |
| Landing Field | $1,500 | -$133 | never | infrastructure, within noise |
| Launch Ramp | $3,500 | -$1,957 ±$1,910 | never | within noise: on the sandbox maps guests rarely walk to a ramp in winter (the ramp is a piste-edge / hiking destination, summer adventure seekers) |
| Skydive Centre | - | - | - | no valid site on the ROI-sandbox maps (it needs the strip first: measured in the real page instead: 71 jumps and $8,455 in 8 busy summer days with 120 guests x 4 days at 6x arrivals, about $1,000 a day at full demand; capacity 4 at a time keeps it below $3,000 a day even then) |

The balance suite's content bot (every building id built over three years, 64 maps) still passes: none of these rows breaks the books.

## 0.7.1 row (docs/chapel.md; `npm run analysis:roi -- --only chapel,touristOffice`, 5 seeds, 180 days from 1 December)

| Building | Capex | Net / year | Payback | Note |
|---|---|---|---|---|
| Chapel | $4,200 | **+$5,044** ±$2,211 | 150 days | within the noise of the guest stream; the year starts in winter, so the summer weddings (about 3-4 a year x about $550) and the charm (+0.06 scenery) are mostly not measured. One per resort by `maxCount`. Cheap-to-mid, does not dominate. |
