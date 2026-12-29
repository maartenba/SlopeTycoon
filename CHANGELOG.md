# Changelog

All notable changes to Slope Tycoon. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.18.1] - 2026-12-29 (pre-release)

### Highlights

- **Title caption gone from dialogs on iPhone**: the "Space: next town" caption no longer sits over the New game dialog on a phone.
- **Phones get new versions on the next launch**: the title screen now installs a waiting update by itself and reloads once, and the app checks for one every time you come back to it.
- **One-time step for phones still on an old version**: close the app completely and open it again once; after that updates arrive on their own.

### Fixed

- The 0.18.0 caption fix never reached iPhones: the title screen never applied a waiting service-worker update, so a home-screen app kept the old shell for ever. `src/pwa/registerSW.ts`, `src/main.ts`, `docs/pwa.md`; tests for the real New game dialog, touch detection and the update path.

## [0.18.0] - 2026-12-29 (pre-release)

### Highlights

- **Ski Museum** (level 3, $12,000): a quiet indoor visit for $8, open all year and much busier on rainy, stormy, foggy or heavy-snow days. A rain or storm day also brings a few more guests when you own one (a small bonus, capped, and a bad day still never beats a good one).
- **Cheese Dairy** (level 2, $8,500): a shop counter on a road selling $11 baskets of cheese all year; next to an Alpine Farm it sells farm cheese in summer, and better still at the Almabtrieb.
- **Both can be built several times**, but extra copies split the same guests. Rudi suggests the museum on a stormy day and the dairy when you have an Alpine Farm; two new trophies, *Rainy day out* and *Say cheese*.
- **Readable signs**: the Snow Tubing Park's TUBING board and every other building sign now show their whole text (they were drawing a quarter of the board), and the new boards stand on posts so they read from any side.
- **Polished screens**: dialogs, sheets, the Level panel, Statistics, Settings and the Load dialog were tidied, with clearer names, wording and spacing, and styled confirmations for bankruptcy and leaving without saving.
- **Phone fixes**: the map now fills the whole screen on an iPhone, and the title-screen caption no longer sits over dialogs.

### Added

- `skiMuseum` and `cheeseDairy` (`src/config/indoor.ts`, `src/sim/attractions/indoor.ts`, `docs/ski-museum.md`, `docs/cheese-dairy.md`); `npm run museum:sanity`; bad-weather pull `indoorPull`, bad-day arrivals `badDayArrivals` (rain / storm only, +1.5 % per museum, capped at +3 %).
- Rudi tips `museum.weather` and `dairy.farm`; trophies *Rainy day out* (1,000 museum visits) and *Say cheese* (2,000 baskets).

### Fixed

- **UI polish pass** (audit of every screen, `.weave/plans/ui-polish.md`): the title-screen caption no longer covers modal buttons and the menu; a tall inspector scrolls above the News button; the phone money is no longer clipped; the lifts drawer's bike badge no longer hides the price; Marketing, Finance, Operations and Pricing sheets use the phone width (close button in the title row); bankruptcy, "leave without saving" and save rename use styled dialogs (rename asks for a name); one tab style; inspectors no longer repeat the closed reason; the Level panel names every unlock ("Snow park") and says "1 month"; Statistics axis labels no longer repeat; the placement error tip is split into short lines; Settings uses one label / slider / value grid; the Load dialog has a Close button and an empty-state hint.
- **Phone: the map drew only in the top part of the screen** (reported on iOS, 0.17.0): the renderer fixed the canvas to an inline pixel size measured once at start-up and only listened to window `resize`; when the iOS toolbar / standalone viewport changed without that event the rest of the screen stayed undrawn. The canvas size now comes from the stylesheet (100 % x 100 %), the renderer follows its container with a `ResizeObserver` + `visualViewport` + `orientationchange`, and the drawing buffer is clamped to the GPU / iOS canvas-area limits (`clampPixelRatio`). Desktop render unchanged.
- **Title-screen town caption** ("Big Mountain · seed N — Space: next town" + Shuffle) can no longer sit over a dialog: it hides while any modal is open and on every touch device (coarse pointer / no hover / `data-touch`, so an iPhone or iPad of any width), and stays below the UI layer.
- Building signs drew only the lower-left quarter of their canvas (`PartBuilder.sign` UVs); the Snow Tubing Park sign is now a 1.3 x 0.65 double-faced board on the booth roof.

### Changed

- Only the staff `progression` golden moved (two unlock rows), `docs/balance.md` "0.18.0".

## [0.17.0] - 2026-12-24 (pre-release)

### Highlights

- **A new scenario, A Breath of Fresh Air**: a valley whose council wants clean power, a whole forest and the cars left at the station. One chairlift, a blue run and $160,000, from 1 October for eighteen months (two winters).
- **Green power is the puzzle**: solar, wind, hydro and biomass offset the lifts' energy bill (the grid still takes at most 60 %), the objectives count the share of the last months, a Train Station brings guests by rail, and the forest must stay whole.
- **Gold needs half your power green for two months and a fifth of the arrivals by train**; the carbon-neutral certificate is a bonus, and the snowscooter and quad bases stay allowed (they only cost sustainability).
- **Rudi points to a first generator on day one** in this scenario, before any energy has been measured.

### Added

- **Scenario *A Breath of Fresh Air*** (`breath-of-fresh-air`, 4 stars, 128 / seed 66, 1 October start, 18 months, `docs/scenarios.md` "0.17.0"): six read-only facts (`greenShare`, `sustainability`, `forestLost`, `railShare`, `ecoCertified`, `greenKinds`), the `scenario` save is v5 (this month's grid sums, written only when > 0; older saves load with 0), bot script `ecoScript`, `scripts/analysis/ecoSeedScan.ts`, `npm run ecoscen:sanity`.

### Changed

- Rudi's `energy.green` tip shows from day one in a scenario with a green-power objective. No golden moved.

## [0.16.0] - 2026-12-23 (pre-release)

### Highlights

- **Snow Tubing Park**: a new family winter venue (level 2, $9,500) with three groomed lanes and a carpet that brings the tubes back up. Families and school classes love it, and each ride is $12 for three laps.
- **It needs a gentle slope with snow**: build it on an even slope beside a footpath, with the ticket hut at the low end. It closes in storms, heavy snow, rain, wind, fog and a thaw, and you can switch it off from its card.
- **A proper little ticket hut**: a pitched roof, a serving window with a counter and a striped awning, a sign board on the roof and a rack of waiting tubes.
- **Rudi can point you to it**: when many of your guests are families he suggests a park, and a new trophy, *Tube time*, counts a thousand laps.

### Added

- **Snow Tubing Park** (level 2, $9,500, `docs/snow-tubing.md`): one 4 x 8 winter family venue with three groomed lanes, a carpet back up and instanced tubes and riders (2 draw calls). $12 for three laps, 09:00-17:00, needs snow on the lanes, closes in storms, heavy snow, rain, wind, fog and a thaw. Several parks share the guests. New site rule `fallLine` (a gentle slope along the lanes with the booth at the low end).
- Families and School groups use it as a winter kids venue; Seniors only watch (appeal 0.4). Rating +1.5 Facilities points (capped), a carpet-motor energy cost, Rudi tips `tubing.build` / `tubing.snow`, the *Tube time* trophy (1,000 laps), a quiet crowd murmur nearby, an inspector card with a Closed switch.
- `npm run tubing:sanity` (real page: refusals, build, a weekday with families and a class, a thaw, save + reload).

### Changed

- Only the staff `progression` golden moved (a new unlock row, `docs/balance.md` "0.16.0").

## [0.15.0] - 2026-12-22 (pre-release)

### Highlights

- **A new scenario, After Work Hill**: a small town hill where the evenings under the floodlights are the business. One winter, 1 December to 31 March, a drag lift, a blue run and $90,000. Light your runs, keep the lifts turning after dark and make the evening tickets pay.
- **Evening skiers now stay for the lights**: guests who planned to ski the evening used to be sent home a quarter of an hour before the night lifts started. They stay now, in Career as well, so a floodlit run is busier. The evening ticket still stops at its share of the day's lift income.
- **More evening guests in After Work Hill**: 60 % of the day guests stay for the lights, the evening ticket is almost the price of the day ticket and can be up to 35 % of the day's lift income.
- **Rudi mentions the lights from day one** in After Work Hill, before the first guests arrive.

### Added

- Scenario `after-work-hill` (the twelfth, 3 stars, 128 / seed 35 balanced, $90,000, starter `lift`; `docs/scenarios.md` "0.15.0 After Work Hill").
- Scenario facts `litRuns`, `eveningRides`, `eveningIncome`, `eveningShare`; scenario modifier `night {capShare, stayShare, ticketShare}`; scenario starter field `lift {kind, difficulty}`. The `scenario` save module stays v4; the `night` module gets optional `mt` / `ls` (the evening share bookkeeping, written only when > 0).
- `npm run nightscen:sanity` (real page, includes a save at 19:30 + reload), `scripts/analysis/nightSeedScan.ts`, bot script `afterWorkScript`.

### Changed

- Career: day guests who ski the evening stay through the gap before the night hours (`LiftOps.nightCloseToday`). Evening tickets are about 3.5 times higher with the same 12 % cap; `analysis:night` guard band 1.4-1.7x -> 4-6x (`docs/night-skiing.md`). No golden moved.
- Rudi `night.lit` shows from day one in a scenario with night numbers (it needed 25 guests at once). Career is unchanged.

### Known

- The evening is a modest part of the income in After Work Hill (about 11-17 % of the lift income in the scripted runs), so the gold evening share is 12 %, not the 20 % first asked for.

## [0.14.2] - 2026-12-22 (pre-release)

### Highlights

- **Fairer scenarios**: the easiest scenarios were being won with most of the time left over, so their goals are now a little bigger. Safe Slopes asks for 2,700 guests, Race Town for 16 club race days, Freestyle Valley for 16 Park Jam days, Family Valley for 3,500 family guests and Powder Dreams for 2,500 guests.
- **Alpine Giant has less idle money**: you start with $150,000 in cash and a $300,000 loan, instead of $250,000 and $400,000.
- **Still winnable**: a scripted test player wins every one of these with at least a sixth of the time to spare, and the gold goals stay for people who play cleverly. First Tracks stays as gentle as before.
- **Family Valley and Powder Dreams checked properly**: the test player now builds what those scenarios need, so both were tuned against a real result for the first time.

### Changed

- Scenario targets: `safe-slopes` guests 1,000 -> 2,700; `race-town` club race days 4 -> 16; `freestyle-valley` Park Jam days 6 -> 16 (optional 12 -> 24); `family-valley` family guests 1,500 -> 3,500 and silver floor 140 -> 160; `powder-dreams` guests 1,200 -> 2,500 and open days 45 -> 55; `alpine-giant` `startMoney` 250,000 -> 150,000 and starting debt 400,000 -> 300,000. Before / after table in `docs/scenarios.md` "0.14.2".

### Fixed

- The budget-respecting test player (`respectBudget`) never built the Ski School, reservoir or snow cannons, so it could not finish Family Valley or Powder Dreams. Its opening now names them per scenario policy (`Bot.budgetSnowmaking`).

## [0.14.1] - 2026-12-18 (pre-release)

### Highlights

- **Lakeside Summer starts a little tighter**: you now begin with $145,000 instead of $180,000. The scripted test player still wins the bronze medal with room to spare and still ends with money in the bank, so the opening is no harder to survive, just less comfortable.
- **All eleven scenarios checked again**: a scripted player was sent through every scenario. Every one is still winnable, none needed a change apart from Lakeside Summer, and the gold goals stay within reach.
- **Phones checked once more**: the scenario cards of Second Chance Peak and Lakeside Summer, Rudi's advice, the Medical Centre and the lift's Evening hours were checked on five phone sizes. Nothing overlaps and every button is big enough to tap.

### Changed

- Scenario `lakeside-summer`: `startMoney` 180,000 -> 145,000 (budget bot: minimum cash $74k, final $98.5k, required set done on day 52 of 60, bronze; `docs/scenarios.md`).
- The 0.14.0 What's new list lost an internal line that was not meant for players.

### Added

- `npm run boot:time` (start-up timing of the production build) and a bundle analysis in `docs/perf.md` (start-up is world generation, not download; no safe split-off found, size unchanged).
- `mobile:audit2` states for the rescue and summer scenario cards, Rudi, the Medical Centre and the lift inspector (`docs/mobile-ui-v2.md` "0.14.1").
- `scripts/shots/look-hero.ts` `lift` parameter (frames the rider and the shadow together). No clean airborne hero shot was found; the site shot is unchanged.

### Known

- With the budget opening the scripted player does not complete Family Valley or Powder Dreams (it cannot place their first buildings); the older $5M player wins both. A bot limit, not a scenario problem (`docs/scenarios.md` "0.14.1 all-scenario check").

## [0.14.0] - 2026-12-18 (pre-release)

### Highlights

- **A new scenario, Lakeside Summer**: one summer on a lake, 1 June to 30 September, with no ski business to fall back on. Open trails, build summer activities, hold a Downhill Race and the Summer Music Festival; the gold medal also wants the Mountain Concert (it needs a gondola) and a good number of tour riders.
- **Hold a Downhill Race in summer**: Rudi now points at the Downhill Race once a valid downhill course stands and none was ever booked.
- **Summer-only scenarios stay quiet about snow**: Rudi does not talk about groomers or the ski school in a scenario that never reaches winter.

### Added

- Scenario `lakeside-summer` (the eleventh, 4 stars, 128 / seed 103 lakeland, $180,000, village only, snowmaking + grooming buildings off; `docs/scenarios.md` "0.14.0 Lakeside Summer").
- Scenario facts `festivalsHeld`, `mtbCourses`, `summerActivities`, `tourRiders`; optional scenario field `startDay` (a scenario may start on an exact day: `startSeason: 'summer'` alone starts on 11 June); `scenario` save module v4 (`tours` / `toursLast`, older saves load).
- Rudi tip `race.mtb.book`; bot script `lakesideScript`, `scripts/analysis/summerSeedScan.ts`.

### Known

- The gold goal of 250 tour riders (the plan said 600) is a calibration guess: the scripted bot carries about 65. The playtest decides.

## [0.13.2] - 2026-12-17 (pre-release)

### Highlights

- **Slanted river stretches keep the river's width**: where a river runs diagonally it is now as wide as a straight stretch (it was about 40 % wider, so the river swelled at every change between straight and slanted steps). The change is subtle on real rivers.
- **Ambulance crosses at night, checked**: I framed a parked ambulance after dark at last. Its roof and side crosses glow the same pink-red as the crosses on the buildings. Nothing needed changing.
- **Jump shadow, checked**: under a freestyler flying off a real kicker the shadow sits straight below the rider on screen, as it should; it only looks far away on a really high jump. Unchanged.

### Changed

- Water (render only): a corner-only diagonal river link is a segment of the field (`kernel` of the distance to the segment, combined by `max` with the tile blur) instead of the 0.13.1 half-tile gap fill: 1.02 tiles across the flow (1.40 before; a straight river is 0.99). Straight rivers, bends, lakes and mouths are bit-identical; no triangle or draw-call change (`docs/graphics-m8.md` "0.13.2").
- `scripts/shots/look4-cross.ts` can hide the buildings to frame a parked ambulance.

### Known

- The angular zig-zag of a river that steps a regular two-across, one-down is still visible: the bank follows the tile chain. A wider blur of the river mask was tried and dropped (it narrowed straight rivers by 0.12 tile and made the banks bumpier).
- Checked on a software renderer (SwiftShader) only: real GPU look is not verified.

## [0.13.1] - 2026-12-17 (pre-release)

### Highlights

- **Rudi speaks up early in Second Chance Peak**: the Ski Patrol Hub tip (the objective asks for one) and a ticket-price tip now show in the first days, before the first guests. The price tip also starts sooner everywhere (at 1.3 times the market instead of 1.4).
- **Pond and lake reflections (High graphics)**: ponds and lakes now show a soft mirror of the wood, ridge or far bank behind them, fading into the sky colour. Medium and Low keep the sky tint.
- **A tidier river mouth**: the thin tan strip where a river runs into a pond is gone.
- **Red crosses glow at night**: the crosses on the first-aid post, Patrol Hub, Medical Centre and ambulances are clearly visible after dark, without lighting up the walls.
- **A softer jump shadow**: the shadow under an airborne freestyler now fades out at its edge instead of ending in a hard disc.

### Changed

- Rudi: `patrol.none` fires from day one when a scenario objective asks for a Patrol Hub; `price.fair` starts at 1.3x (kept down to 1.2x), has impact 3, and a scenario with lifts shows it before the first guests (`docs/advisor.md`). Messages per day are unchanged (0.56 in `npm run analysis:rudi`).
- Water (render only): High traces the reflected view ray through a per-tile height and colour map (`docs/graphics-m8.md` "0.13.1"): 0 draw calls, 0 triangles, no render target; about +1.6 % frame time on the software renderer (not a GPU number). A river whose tiles only touch at corners keeps a steady width; the river-mouth surface is never lowered under the bed.
- Red-cross glow 0.55 -> 2.8 on the cross colour only; the freestyler jump shadow is a soft radial sprite. No sim, save or golden change.

### Known

- Reflections show big shapes only (a wood, a ridge, a far bank); single trees, buildings, lifts and guests are not reflected, and from some angles the pond mostly shows sun glitter.
- The stair-step kinks of dug rivers on diagonals are smaller but still there (about 0.08 tile of centre-line wobble).
- The night glow on the ambulance crosses is the same shader snippet as on the buildings, but I could not get a clear night shot of a parked ambulance, so it is not checked by eye.
- Checked on a software renderer (SwiftShader) only: real GPU cost and look are not verified.

## [0.13.0] - 2026-12-17 (pre-release)

### Highlights

- **A tenth scenario: Second Chance Peak**: take over a run-down resort with a loan the last owner left behind: an old chair that breaks every week, no patrol, no groomer, a hut for a lodge and tickets priced too high. Fix what breaks, win the guests back and repay the bank before it loses patience. It starts in autumn, so you have 20 days to prepare before the snow.
- **Early repayment matters**: the starting loan came with no cash, and you can pay it off in full at any time. The objectives ask for 30 open days without a breakdown, a Ski Patrol Hub, 4 stars, happy guests, the bank repaid and $80,000 profit in a year.
- **The bank means it**: in this scenario the bank forecloses after 120 days more than $50,000 in the red (and there are no new loans).

### Added

- Scenario `second-chance-peak` (4 stars, 128 map, autumn start, 2 years; `docs/scenarios.md` "0.13.0 Second Chance Peak"), listed between Race Town and Alpine Giant.
- Scenario engine: `starter: 'rescue'` (a worn, mis-priced starting resort), `startingDebt.deposit: false` (a debt without cash), `startRating` (a poor starting rating that recovers at the normal pace), `failure.foreclosure` (an automatic foreclosure for one scenario), and the facts `daysWithoutBreakdown` (open days) and `loansCleared`.
- Saves: the `scenario` module is v3 (open days without a breakdown); the loans record keeps the tracked starting loan only when a scenario asks for it. Older saves load unchanged.
- Bot script and tests for the new scenario (budget bot wins with 39 % of the deadline left, never below $0; doing nothing loses on day 90); `npm run scenarios:sanity` covers it.

### Known

- The poor reputation is the real state of the resort: the rating starts at 2 stars and is back at 2.5-3 within about five days. A thin-snow "sunny red run" is not engineered: no snowmaking and no groomer is what closes the runs in a thaw.

## [0.12.3] - 2026-12-15 (pre-release)

### Highlights

- **Evening hours: Auto**: a lift's **Evening** setting now has an **Auto** choice (until 20:00 with a lit run), and every new lift starts on it. Floodlight a run and the lift at its top simply stays open until 20:00; no extra click. Off, 19:00, 20:00 and 21:00 are still there and always win over Auto.
- **Smooth shorelines in the snow**: the sharp tan diamond-shaped patches that stuck out around ponds and rivers in winter are gone. The sandy bank now follows the same smooth curve as the water, in winter and summer, from every camera angle.
- **Rudi is calmer about evening lifts**: the "a lit run with no evening lift" tip only appears when the lift at the top really does not serve the evening (Evening set to Off, or opening hours set by hand), and its text now says so.

### Added
- **Auto evening hours** (`src/sim/ops/LiftOps.ts` `nightClose` / `nightIsAuto` / `setNightAuto`, `NIGHT.autoClose` 20): `nightTo` absent = Auto, `0` = Off, 19..21 = a manual time. Auto needs the day hours on Auto (daylight); a lift with hand-set hours is never extended. An Auto lift only counts as running at night while a lit run starts at its top. The inspector select reads 'Auto (until 20:00 with a lit run)', Off, 19:00, 20:00, 21:00 with one help line under it.
- **Save**: `lifts` module v5. Loading an older save: a lift whose evening was never set and whose day hours are on daylight becomes **Auto**; a lift with a manual evening time keeps it; a lift with hand-set day hours and no evening time becomes explicitly **Off**. Nothing about Auto is stored for a default lift, so a resort that lights nothing hashes exactly as before (no golden moved).

### Fixed
- **Pond / river bank diamonds** (`src/render/TerrainGeometry.ts`, `TerrainMesh.ts`): water tiles carry no snow in the sim, so the terrain drew each pond tile bare, and the bare tile outline showed outside the smooth water contour at convex corners as sharp tan diamonds. A water tile now draws its land neighbours' snow, the shader keeps the snow off only where the blurred water share is high, and the water share kernel is radial (it was a separable square kernel whose low iso-lines were diamonds). No new triangles or draw calls.

### Changed
- Rudi `night.nolift` text: set Evening to Auto, 19:00, 20:00 or 21:00.

### Known
- At a river mouth a small tan sliver of the water mesh (a corner wedge) still shows beside the sand band; it is far smaller than the old diamonds but it is there.
- The bank band looks right on the software renderer on ponds and a dug river; I have not seen it on a real GPU or on every lake shape.

## [0.12.2] - 2026-12-15 (pre-release)

### Highlights

- **The red crosses glow at night**: the crosses on the Medical Centre, the Ski Patrol Hub, the First-Aid Hut and the ambulances now give off a soft red glow after dark, the way the windows glow warm.
- **Rounder, softer floodlights**: the lamp heads on the floodlit-run masts are a rounded housing now, not a square box, and they glow less harshly. At dusk they still read as lights.
- **Autumn street trees**: a few trees with turning leaves stand beside the village roads and footpaths from October to mid-November. They are decoration only and never block anything you want to build.
- **Smaller falling leaves**: the autumn leaves are about a third smaller, so they read as leaves and not as confetti, in the map view and in the ride and walk views.
- **Water**: where a river meets a lake the shoreline is smoother and the small tear at the river mouth is closed (it still has a faint notch at one corner), and lakes pick up a soft reflection of their banks. The mesh is finer, so rivers and lake edges are rounder when you zoom in.

### Fixed
- **Water mouth tear** (`src/render/Water.ts`): at a river mouth the lake's corner wedge claimed the land tile before the river's own, looser test could, so a tile between the two thresholds was never drawn and the contour tore; and the lake wedge was flat at the lake level, so it sank under the rising bank. A tile is now claimed only when it is drawn, and the wedge follows the bank (never below the lake level). The contour mesh is 4 x 4 cells per tile (was 2 x 2).
- **Steadier tests** (`src/game/saveState.ts`): `stateHash` rounds the float animal positions in the `nature` part to 1e-3 before hashing, so a last-bit maths difference between Linux and macOS can no longer change it; the CI-only `nature` exemption in `tests/sim/staff.test.ts` is gone. Saves are unchanged.

### Changed
- Floodlight mast: lamp head is an 18-triangle rounded housing (was a 12-triangle box), emissive 1.1 (was 2.2); per tier 30 / 50 / 58 triangles a mast (was 24 / 44 / 52).
- Falling leaves: size 0.14-0.20 tiles (was 0.20-0.29), pixel floor 5 (was 8), perspective factor 0.26 (was 0.3).
- Jump shadow of an airborne freestyler: a larger (about 0.42 x 0.34 tile), darker (0.45, was 0.38) patch that slides a little away from the rider and shrinks only gently with the height.

### Known
- The jump shadow is a plain dark disc with a hard edge (seen close up in the harness, `look3-air-after2`); I did not get a shot with the airborne rider and the shadow both in frame. It is not a soft shadow.
- The river-mouth notch is not gone: a small sliver of bank still shows at the concave corner, and the river banks still wobble a little where a diagonal river steps across tiles. The bank geometry itself (sloped fillets) was not changed, because roads and buildings are draped on the same terrain heights.
- Lake reflections are still the shader fake (sky, clouds, trees, now the bank tint), not a planar mirror; the bank tint is faint.
- Not checked on a real GPU.

## [0.12.1] - 2026-12-15 (pre-release)

### Highlights

- **Lifts no longer vanish when you bulldoze under them**: clicking a tile under a lift's cable with the bulldozer now removes only what is on that tile (piste paint, a path, a tree). A lift goes only when you click a station or a tower.
- **Patrol huts by a path or a trail**: the Ski Patrol Hub can now stand next to a footpath or a hiking trail, not only a road, so you can put one high on the mountain.
- **The Medical Centre**: a big first-aid post for resort level 5, with a big red cross and a rounded ambulance whose blue light flashes on a call (the Patrol Hub got the same ambulance). It reaches 45 tiles, drives out to minor and major injuries and treats them on the spot, so far fewer guests end up in hospital. On a large map one centre covers more piste than several huts.
- **Rudi is calmer and Show me works**: the same tip no longer keeps coming back, only one optional suggestion is on the card at a time, and Show me no longer fails for tips at the edge of the map or tips about a building you have not placed yet.
- **First aid and the helicopter**: Rudi's first-aid check now counts the helipad's reach too.

### Fixed
- **Bulldozer**: clicking a tile under a lift's cable no longer demolishes the lift. Only a station or tower tile removes a lift with the bulldozer; the cable still selects the lift in Select mode (`pickLift`).
- **Rudi**: quieter and 'Show me' always has somewhere to go. A rule that stops and starts again stays quiet for a few days (info 3, warn 1.5, the bear 6; urgent advice is never delayed), only ONE optional suggestion (chapel, tours, campaigns, events...) is on the card at a time, targets at the map edge (a bear) are clamped, a build tip with no free site opens its drawer card, 'Show me' wins over 'Follow' on a guest, and in the ride / walk / photo views it says so instead of doing nothing. Messages entering the card: 2.8 per winter day before, 0.6 after (`npm run analysis:rudi`).

### Added
- **Medical Centre** (`docs/medical-centre.md`): level 5, $16,000, needs a Patrol Hub, road or footpath access, 45-tile first-aid radius, treats minor and major injuries on site (major patients recover 85 % instead of 50 %), critical cases still go by sled or helicopter; Rudi tip `medical.centre`; `npm run medical:sanity`, `npm run analysis:medical`.

### Changed
- The parked ambulance at the Ski Patrol Hub is now the same rounded van as the Medical Centre's (one instanced mesh, light bar flashes while a sled is out; steady at 10x, dark with reduced motion).
- The Helipad's reach counts for Rudi's `aid.gap` check (not as patrol cover).
- **Ski Patrol Hub** can stand next to a footpath or a hiking trail as well as a road (access `road`, `path`, `trail`).

## [0.12.0] - 2026-12-14 (pre-release)

### Highlights

- **Floodlit runs and evening lift hours**: from resort level 2, light a run (the masts go up along it by themselves, and you get half the cost back when you switch it off) and keep a lift that starts at its top open until 19:00, 20:00 or 21:00. The other runs close at dusk as "Dark: not floodlit".
- **Evening skiers and tickets**: some of the guests who stay on ride under the lights and pay a small evening ticket. It is not free: the masts use power, the evening shift costs staff, and the snowcats groom the lit run last.
- **Fog mornings**: on a thick fog morning the chairs and gondolas that reach above the fog stay shut from 08:00 until about 11:00, then it clears and the late guests arrive. The lower lifts keep running, and the fog on screen matches. It happens about once a winter.
- **Tips and a trophy**: Rudi has two new tips (light a run, and a lit run no lift serves), the trophy *Under the lights* is for 500 evening rides, lit runs show a lamp in the Runs overlay, and the run inspector says when a run was groomed late.

Added: floodlit runs (`RunSettings.lit`, `runs` module v4), lift night hours (`LiftOpsData.nightTo`, `lifts` module v4), evening skiers (hash based, no RNG), the evening ticket under a 12 % daily cap, the fog story (`weatherStories` v2, the `fog` lift hold), the `night` save module, `npm run night:sanity`, `npm run analysis:night`, `npm run analysis:fog`, `docs/night-skiing.md`. Also: fog is milder (about one fog morning a winter, three at most; when it lifts at 11:00 there is a news line and the late arrivals come), two Rudi tips (light a run; a lit run no lift serves), the trophy *Under the lights*, a lamp on lit runs in the Runs overlay and a Groomed late note in the run inspector. Fixed: rating tips wrap inside the card. Balance: no golden moved (verified by the full gate); night skiing and fog are measured in `docs/balance.md` "0.12.0 night skiing + fog closures" (evening tickets about 1.47x the lighting cost; fog about -0.3 % of yearly income).

## [0.11.0] - 2026-12-09 (pre-release)

### Highlights

- **Powder mornings**: after a heavy snowfall the next clear morning is a powder morning. More guests come, and the first skiers on the lifts pay a little extra for first tracks. New trophy: First tracks.
- **A thaw has a reason**: in a warm spell the thin low parts of runs close as "Thaw" and reopen when it cools. Snowmaking that has built a base keeps a run open.
- **Avalanche danger on pistes**: an uncovered run at high danger is closed until it settles. A Patrol Hub covering the run means it is never held, and its slopes are blasted at night.
- **Wind holds**: on a stormy-snow day the high chairs and gondolas stop for a few hours around midday while the lower lifts and T-bars run. Guests head for the lodge and the spa. A clear day after it is a bluebird day.

Added: `WeatherStories` (`src/sim/weather/WeatherStories.ts`, numbers in `src/config/weatherStories.ts`, `docs/weather-events.md`), save module `weatherStories` v1 (older saves load with no story), `OpenStatus.clearClosures`, `Weather.spell`, a `windHold` hook in `LiftOps`, four Rudi tips, the *First tracks* achievement, story lines in the Events panel, `npm run analysis:weather` (economy guard, +-5 % per seed and year) and `npm run weather:sanity`. Booked race days and Park Jams that an avalanche hold keeps closed move one day later (or are refunded with a news line). Balance: the staff / bot goldens and the year-report snapshot were re-recorded on purpose (`docs/balance.md` "0.11.0 weather stories"). Deviations: festivals are not moved (a running concert keeps its gondola, so no hold reaches one); the powder happiness is a one-off cheer for every guest, not per ungroomed run; the story arrivals only run with `autoEvents`.

## [0.10.3] - 2026-12-08 (pre-release)

### Highlights

- **The tutorial knows the speed keys**: the "Control time" step now mentions the 0 to 3 keys next to the speed buttons, Space, plus and minus.
- **It says when they do not work**: the same step tells you the number keys only work while no drawer is open.
- **Nothing else clashed**: I went through every tutorial step, hint and message for number keys. None of them told you to press a digit, so the 0.10.2 speed keys do not conflict with the tutorial.

### Known issues

- The freestyler hero frame (`scripts/shots/look-hero.ts`) is kept for my own use and is not on the site: the shadow on the snow is hard to see in it.
- The small kink at the river mouth is still not fixed: two render changes showed no difference in the pictures and were taken out again.

Changed: tutorial text `step.speed.text` (`src/tutorial/strings.ts`). Tooling: `scripts/shots/look-hero.ts` now skips riders that have other guests within 3 tiles and takes sensible arguments (output, zoom, yaw, minimum height, width, height, isolation radius). No sim, save, golden or render change.

## [0.10.2] - 2026-12-07 (pre-release)

### Highlights

- **Speed keys**: press **0** to pause and **1**, **2** or **3** for 1x, 3x or 10x speed (the number row or the numpad). While the Buildings drawer is open, or the terraform, tree or landscape tool is active, the digits keep picking items and modes as before, so use Space, + and - there, or close the drawer.
- **Rounder buses and trains**: the coaches, minibuses and the train get a softer roof shoulder and a rounder nose and tail, so they read less like boxes.
- **Two guide pictures retaken**: the race course and the snow park pictures now show the action closer up (the race one with the timing hut and its board).

Added: `speedDigitAction` / `installSpeedDigitKeys` (`src/ui/shortcuts.ts`), the Help list and the guide's Keyboard page. Fixed (tooling only): the screenshot harness silently clamped every zoom above 8 on a 64 map to the same framing (the game's own zoom cap); shots now lift the cap and warn when a zoom is clamped (`docs/visual-qa.md`). Triangles: coach 2,108 to 2,460, minibus 1,408 to 1,632, train 3,284 to 3,852 (Low coach 1,388 to 1,612); draw calls unchanged (one instanced mesh per kind).

Known: a clean single-freestyler hero picture was not achieved; the river-mouth bank still shows a small angular kink where the lake foam band ends; the snowcat and the tractors were not changed (already lofted in 0.5.0). Render scale 1x versus 2x: see `docs/graphics-m8.md` "0.10.2".

## [0.10.1] - 2026-12-07 (pre-release)

### Highlights

- **Rounder cars**: the cars get a smoother body (softer shoulders and roof, a rounded nose and tail), so they read less like boxes at normal zoom.
- **A choice of render scale**: Settings > Graphics has a new Render scale (1x, 1.5x, 2x). A higher scale draws the picture at a larger size and shrinks it back, which softens the shimmering edges of buildings and lifts while you move the camera. 1x is the normal look and stays the default; the game drops back to 1x by itself if it runs slowly. It is not offered on touch devices.
- **Hill shadows you can see**: on High, a ridge now shades the slope behind it where you can actually see it, and the water in ponds and rivers mirrors soft clouds.
- **A smoother sky on High**: the sky gradient is eased and carries a fine grain, so the big blue ramp shows less banding.
- **Freestyle jumps are easier to read**: a rider in the air leans forward and has a small shadow on the snow below.

Known (looks I tried or skipped): the pond and river banks were already smooth contours, so there was no vertical edge to fix and the river-mouth bank was not re-checked; the snowcat and tractor were not touched; the `race-course` picture in the guide is unchanged (my attempt at a better camera did not frame it better). Changed (render only): `buildCar`, `Water.ts`, `ShadowRig` hill sun, `TerrainMesh`, `Lighting.skyCss`, `GuestRenderer`, `Renderer.setRenderScale`. No save, simulation or golden change.

## [0.10.0] - 2026-12-03 (pre-release)

### Highlights

- **Three new scenarios**: **Race Town** (4 stars: mark a race course, hold club race days, host the World Cup for the gold), **Freestyle Valley** (a snow park, a Halfpipe and Park Jam days) and **Wellness Retreat** (a Hot Spring Spa, a Luxury Hotel, a chapel, weddings for the bonus). Nine scenarios in all.
- **New goals**: the new scenarios ask for club race days, Park Jams, spa visits and weddings, and count them as you play.
- **Everything unlocked from the start** in the three, so race days, Park Jam and the World Cup need no resort level; Wellness Retreat starts in winter, when the spas are busiest.
- **Scenarios listed from easy to hard**: the picker runs from First Tracks to Alpine Giant by difficulty.
- **Rudi suggests a Club Race** once a valid course stands in winter, and suggests the spa in Wellness Retreat whatever the guest mix.

Added: scenario facts `raceDays`, `worldCupsHeld`, `raceCourses`, `snowParks`, `parkJams`, `spaVisits`, `hotSpringSpas`, `weddings`; lifetime counters `RaceDay.held` and `ParkJam.held` (saves: `raceCourse` v3, `snowPark` v3, written only when > 0, older saves load; no golden moved); weddings run in a scenario that counts them; bot scripts (`src/game/botScripts.ts`), `npm run scenarios:sanity`, `scripts/analysis/scenarioMargins.ts`, `scripts/analysis/wellnessSeedScan.ts`; the Rudi tip `race.day.book`. Docs: `docs/scenarios.md` (nine scenarios, bot margins), `docs/race-course.md`, `docs/snow-park.md`, `docs/spa.md`, `docs/chapel.md`; the guide (Career & scenarios) and the site mention nine scenarios. Playtest tuning: Race Town asks for 4 club race days, Wellness Retreat for 1,200 spa visits.

## [0.9.3] - 2026-12-02 (pre-release)

### Highlights

- **Bathers really show in the pools**: the swimmers added in 0.9.2 were nearly always missing in normal play, because a spa is rarely full and a visit is short. The Thermal Spa and Luxury Hotel pools now show the people who were in them within the last two game hours, as many as there were at most.
- **Easier to see**: the bathers are a bit bigger, so heads, caps and hair read at the default zoom.
- **A real picture**: the Thermal Spa picture in the guide is retaken in an ordinary game, with nothing staged, and shows bathers in the steaming pool.

Fixed: pool bathers hidden when the real occupancy was zero at that frame (view only: the simulation, income, saves and goldens are unchanged). Added: `poolViews()` (the one mapping from the simulation to the pool view), a regression test on a real simulation, and `spa:sanity` now checks bathers without staging.

## [0.9.2] - 2026-12-02 (pre-release)

### Highlights

- **Thermal Spa**: a timber bath house with a steaming outdoor pool, open all year (level 4, $26,000, $22 a visit). Bathers come all day, and it is noticeably busier from 15:30 to 20:00 when skiers and hikers come back, in winter and in summer. One spa earns a modest profit; a second shares the guests.
- **Hot Spring Spa**: build it within three tiles of a spring (natural, or one you place) and the heating costs half as much, the spa is a little more popular and the water turns a mineral green.
- **Bathers in the pool**: a few swimmers with caps and hair of every colour bob in the spa (and the Luxury Hotel pool), as many as are really inside; in summer a couple sit on the edge.
- **Steam and glow**: the pool steams in the cold at any hour, and at night the windows and lanterns glow; zoom in and you hear the water lapping.
- **Wellness & Views**: a spa on its own now meets the campaign's pool requirement, and Rudi suggests one on a winter day when couples and seniors fill the resort.
- **Soak it in**: a new trophy for five hundred spa visits in one game.

Added: the `spa` building (several allowed: they share the same guests and the Facilities bonus counts once), `src/config/spa.ts`, `SPA` in `config/energy.ts` (heating x1.5, x0.75 at a spring), the Rudi tip `spa.build`, the `spa` proximity audio, the `spaVisits` fact, `npm run spa:sanity`, `analysis:roi -- --copies N`. `SMOKE.steamMax` 3 -> 4. No save format change (no new module; the Hot Spring state is derived). Balance: only the staff golden `progression` part moved (one unlock row), `docs/balance.md` "0.9.2". Docs: `docs/spa.md`.

## [0.9.1] - 2026-11-30 (pre-release)

### Highlights

- **Park Jam day**: book a freestyle contest on your snow park for a winter weekend (Events, $2,500, level 3). The park closes to everyone else from 10:00 to 14:00, a field of riders lands tricks on it, guests walk down to the foot of the park to watch, a sponsor pays, and the winner and the judges' score go into the news and the run's inspector.
- **Higher airs**: freestylers now climb the kicker, leave the lip and fly a long, high arc before landing, with spins on the bigger jumps; boxes and rails are ridden on top.
- **A Halfpipe that reads**: orange coping, a dark steel-blue channel, riders at the size of normal guests, and a pipe that lies on the slope, so most small maps have a site for it.
- **Features keep clear of buildings**: kickers, boxes and rails no longer land on snow cannons or other buildings beside the run; they shift one tile or are left out.
- **Rudi on the jam**: with an open park at level 3 in winter and no jam booked yet, Rudi suggests booking a Park Jam day in Events.

Added: the Rudi tip `park.jam`, the Park Jam day (`ParkJam`, `snowPark` save module v2: older saves load with no jam), `analysis:park -- --jam 1`, the `park:sanity` Park Jam story. A Park Jam day shares the one event day a week with race days. Balance: no golden moved.

## [0.9.0] - 2026-11-25 (pre-release)

### Highlights

- **Snow parks**: mark a blue, red or black run of 100 m or more as a snow park (level 3) and kickers, boxes and rails appear along it by themselves. The snowcat keeps it shaped; leave it ungroomed and it wears out and riders stay away.
- **Freestylers**: a new winter guest in magenta jackets rides the park, throws airs and spins off the kickers, slides the boxes and rails, and pays a small fee. Snowboarders lean towards a park a little too.
- **Halfpipe**: a placeable snow pipe (level 3) beside a park run. Pipe riders carve it while freestylers are about, and the park draws a few more riders.
- **Rudi and a trophy**: tips for a run that could be a park, one that is almost long enough and one that has worn out, and the *Stomped it* trophy for a hundred tricks.

Added: `park:sanity`, `analysis:park`, the `snowPark` save module (older saves load with no park), the Freestyler type (index 16), the unlock rows `snowPark` and `halfpipe`. Balance: only the staff golden `progression` part moved (docs/balance.md "0.9.0").

## [0.8.3] - 2026-11-24 (pre-release)

A small update: a Rudi tip for runs just under the race-course minimum, a flash that follows the light, and a fix for a bug that only test runs could hit. Old saves keep working; nothing moves in the economy.

### Highlights

- **Rudi on a run that is almost long enough**: if a red or black run (or a bike trail) with a Start or Timing Hut beside it is only 1 to 10 m short of the 50 m a race course needs, Rudi says how high it is and suggests lengthening it a few tiles downhill.
- **A flash that follows the light**: when a photographer takes a picture the camera flash is a small glint in daylight and a bigger, slightly longer flash at dusk and at night. (The raised camera pose itself has been there since 0.6.6.)
- **Old saves keep working**: no save format, balance or economy change in this release.

### Changes

- **Cross-sim state leak fixed** (developer-only, the game runs one sim per page): the guest piste-traffic counter was a process-wide static (`PisteTraffic.sink`), so the LAST created sim received the traffic of every live sim. Two sims in one process (a test, a bot, `analysis:race` building a control and a booked resort) diverged from the same seed, and tests had to call `attachTraffic()` before each tick. Traffic now goes through the sim's own nav world (`onPisteTraffic` -> `PisteQuality.recordTraffic`). `tests/game/simIsolation.test.ts` runs A, B, A in one process, two live sims of one seed advanced alternately, and the race-day scenario with a second sim alive, and asserts identical hashes. No golden moved (`docs/balance.md` "0.8.3").
- **Rudi tip `race.course.short`** (`docs/race-course.md`): `RaceCourse.nearMiss()` (a pure read) finds an unmarked red / black run or trail with a hut near its top or foot and a drop within `RACE.nearMissM` (10 m) under `RACE.minDropM`; the tip names the run ("Red Run 1 drops 46 m: a race course needs 50 m") or "This bike trail". A refused mark already says the same through the run's own refusal text.
- **Light-aware photographer flash** (render only, `docs/photographers.md`): `PHOTO_SHOOT.flashDay` (0.55 of the full size by day) and `flashLongerAtNight` (+50 % life) scale the existing pooled flash sprite by `lighting.nightUniform`. Same sprite, no new draw call or material, no noise. No sim, save or golden change.

## [0.8.2] - 2026-11-24 (pre-release)

A summer twin of the race course: a mountain-bike downhill on the same huts. Old saves keep working; nothing moves in a resort without a downhill course.

### Highlights

- **Downhill courses**: a red or black mountain-bike trail with a Start Hut at the top and a Timing Hut at the foot can be marked as a downhill course in Operations -> Runs.
- **Downhillers**: a new summer guest type that rides the course in laps, pays a small course fee and eats at your lodges.
- **Downhill race days**: book a weekend Downhill Race in summer; the trail closes to riders from 10:00 to 14:00, spectators gather at the finish and the winner's time goes on the board.
- **Shorter courses**: a race course now needs a drop of 50 m instead of 60, so more runs qualify.
- **Run names follow the colour**: repaint a blue run red and it becomes Red Run N instead of staying Blue Run 1. Names you typed yourself never change.

### Changes

- **Downhill course** (`docs/race-course.md` "Downhill course"): a second run index over the MTB trail layer (`RunIndex` `layer`), the same validity rules as a ski course (red or black, 50 m drop, huts within 2 tiles of each end), ids derived from a trail tile (`RACE.mtb`), up to three per kind.
- **Downhiller** guest type (index 15, summer, `@mtbCourse`): goals forced to the foot of an open course, 3-5 laps, $14 course fee a day; arrival demand follows the course surface (`RACE.mtb.surface` 0.9 x difficulty fit) and caps at 10 riders per course.
- **Downhill Race** (the Club Race on a downhill course): summer only, same booking rules and sponsor pool; closed bike nav on a closed MTB tile.
- **Reachability**: a downhill course no bike lift reaches is shown as "not usable" with the reason (Runs row), Rudi says "Riders can't reach the top of Downhill N", and it draws no riders.
- **Riders follow the course**: a downhiller takes the lift, rides to the start and then rides exactly the course tiles to the foot; a lap counts at the foot.
- **Orange jerseys**: the Downhiller look used the wrong cloth index (green); it is orange now.
- **A removed trail** leaves its course inactive with a reason (it returns when the trail is rebuilt); **"Downhill N"** keeps its number when another course is unmarked.
- Downhill Race is a smaller race (8-12 riders, 8 / 10 spectators, sponsor pays 60 %) so a race day stays under 1.5x a normal summer Saturday (x1.12-1.38).
- **Minimum drop 50 m** (`RACE.minDropM`, ski and downhill; refusal text, guide and docs follow). Seed 23 on the 64 map now qualifies for a ski course; `analysis:race -- --raceday 1` compares a race day with the mean of three Saturdays (x1.02-1.38).
- **Run names after a repaint**: an auto-generated run name takes the new difficulty with the next free number of that colour (numbers are never reused); a split part ("X (2)") and a player name keep theirs. Names are not part of `stateHash`.
- **Text pass** on the race texts: Start Hut / Timing Hut casing, "World Cup Race" in the news and Events strip, "1 racer today", the booking toast says Downhill Race for a trail, a plainer Rudi tip for an unreachable trail.
- Saves: `raceCourse` v2 gains an optional `todayMtb`, `mtbNo` (course numbers) and `mtb` on a session; the `runs` module stores downhill course ids (>= `RACE.mtb.idBase`). No golden moved (`docs/balance.md` "0.8.2 downhill").

## [0.8.1] - 2026-11-18 (pre-release)

A race-day update for the race courses of 0.8.0. Your old saves keep working; nothing moves in a resort without a booked race day.

### Highlights

- **Club Race days**: book a Saturday or Sunday race on your course ($3,000, one a week). The run closes to the public from 10:00 to 14:00, the results go on the timing board and into the news.
- **Spectators**: guests walk over to the Timing Hut, stand around the finish and then eat and drink at the shops nearby, so a race day is a day to see.
- **A sponsor for your course**: each course gets one of ten made-up Alpine sponsors that pays a little per race and gives a small, fading rating boost.
- **The World Cup on your course**: it now needs a race course on a red or black run, runs a real race every day on it, and a black course draws a bigger crowd.

### Changes

- **Race days** (`docs/race-course.md` "Race days"): the Club Race card sits in Marketing -> Events -> Race day. 10:00 the run closes ("Race day"), a field of 20-30 starts, 14:00 results (winner time, spectators, income). A course that is closed or inactive at 10:00 cancels the race and refunds the fee. A race day earns at most about 1.3 times a normal Saturday (`npm run analysis:race -- --raceday 1`).
- **Spectators** are existing guests (cap 18 red / 28 black for a club race, 32 / 40 for the World Cup, never more than 40); they stand at the Timing Hut until 14:00 and are hungry afterwards.
- **Sponsors**: a pool of ten fictional names (`src/config/raceSponsors.ts`, checked against a denylist of real brands), one per course, shown on the timing board and in the news.
- **World Cup**: needs a race course (red or black) instead of a bare black piste; the grandstand and finish banner stand by the course's Timing Hut; a black course adds x1.08 arrivals. A save with a World Cup booked and no course keeps the old look.
- The timing board shows "RACE DAY - LIVE" during a race and the winner's time for three days after; the third line is the sponsor.
- Saves: `raceCourse` module v2 (bookings, the running race, results, sponsors, the rating bonus); v1 saves load with no race day; no golden moved (`docs/balance.md` "0.8.1 race days").

## [0.8.0] - 2026-11-18 (pre-release)

A race update. You can now turn a steep run into a race course, and racers come to train on it. Your old saves keep working; the economy and the desktop look are unchanged.

### Highlights

- **Race courses**: mark a red or black run as a course, put a Start Hut at the top and a Timing Hut at the foot (level 3), and red and blue gates go up along the run by themselves.
- **Racers**: a new winter guest type that trains on an open, groomed course, skis fast, does a few laps and pays a small course fee. A black course draws more of them than a red one.
- **A timing board**: the Timing Hut shows the best time and how many racers came today, and the run inspector shows the same.
- **Advice and a trophy**: Rudi suggests a course and reminds you to groom it, and *Through the gates* rewards 100 laps.

### Changes

- **Race course** (level 3): mark a red or black run (50 m of drop or more) as a course in its inspector or in **Operations → Runs**, with a **Start Hut** at the top and a **Timing Hut** at the foot ($6,000 / $14,000). Red and blue gates go up along the run by themselves, the Timing Hut shows a live board (best time, racers today). The button names what is missing.
- **Racers**: a new winter guest type that trains on an open, groomed course: faster, a few laps each, a small course fee on the first lap of a day. A black course draws more than a red one, an ungroomed one far fewer; other skiers can still use the run. Rudi suggests a course and nags about grooming it; achievement *Through the gates* (100 laps).
- Tooling: `npm run race:sanity` (real-page story) and `npm run analysis:race` (course ROI: a black course roughly breaks even, a red one costs a few thousand a year; see `docs/race-course.md`).
- Saves: `runs` module v2 (optional `course` list) and the new `raceCourse` module; v1 saves load with no courses. The staff golden `progression` part moved (two new unlock rows); nothing else did (`docs/balance.md` "0.8.0 racers").

## [0.7.2] - 2026-11-16 (pre-release)

A small update for the chapel. Your old saves keep working, and the economy and the desktop look are unchanged.

### Highlights

- **Wedding guests follow the paths**: the party now walks along your footpaths and roads from the Base Lodge to the chapel and on to the meal, instead of cutting straight across the grass.
- **The party stays together**: the couple go first and the guests trail behind them in a small line.
- **A picture of the chapel on the website**: the guide page *Pizza, bakery, chapel & the sky* now shows a wedding at the chapel door.

### Changes

- Weddings: the two walks use the footpath / road network (`routeOnPaths`, a deterministic search over path tiles); the walking time follows the real route length; the routes are saved in the wedding record, so a save in the middle of a walk loads the same picture. With no connected path the party walks a straight line and it is logged; saves from 0.7.1 without routes load as straight lines.
- Tooling: `npm run chapel:sanity` asserts that every walking position is on a path tile except at the doors; its screenshots are now `.weave/shots/chapel2-*.png`.
- Checked: the 6x6 px spot in the desktop top bar (0.0027 %) is not run-to-run noise (two runs of the same commit are identical) but a one-letter glyph antialiasing difference in the "Graphics: med" button against 0.6.6; layout is unchanged, so nothing to fix.

## [0.7.1] - 2026-11-16 (pre-release)

A small update: a chapel for the village and some phone and desktop tidying. Your old saves keep working, and the economy and the desktop look are unchanged apart from the ground profile.

### Highlights

- **A mountain chapel with weddings**: a whitewashed chapel with a bell tower (level 2, one per resort). It adds a little village charm to the rating, and now and then, mostly on a summer Saturday, a wedding party walks to the door, the bell rings and they celebrate at a lodge nearby.
- **A compact ground profile on desktop**: while you place a lift or a piste, the profile is one small line with a sparkline; click it for the full chart.
- **Landscape trail painting on phones** works again in the touch test (the test started the stroke in the wrong place; the game itself was fine).
- **Smaller phone polish**: the month-end card is a one-line chip under the banner row instead of a card on top of others, and the **...** menu works with the arrow keys.

### Changes

- New building: **Chapel** (2 x 3, $4,200, $8 a day, level 2, footpath or road, one per resort); village charm +0.06 scenery while it is connected (`docs/chapel.md`).
- Weddings: seeded and rare (Saturdays, 45 % summer, 20 % spring and autumn, 8 % winter), a party of 4 to 6 walks from the Base Lodge, two bell strikes at the start and the end of a two-hour ceremony, then a meal at a lodge, cafe or pizzeria within 40 tiles (about $110 a person); news items; Rudi tips; the trophy *Wedding bells* (three weddings in one game).
- The hour chime comes from the chapel when there is one (same soft bell, same rate limit; no new sound file).
- Desktop and tablets: the ground profile of lifts and pistes is a compact pill in the placement area; a click opens the full chart under it, Esc or a click outside closes it. Phones keep the tool-bar sparkline.
- Phones: the month-end and level-up cards sit under the banner row, one at a time, and the month card starts as a one-line chip; the **...** menu has Up / Down / Home / End, Esc closes it and gives the focus back to the button.
- Touch test: trail strokes in the e2e now start on a lodge tile (landscape trails 21/21).
- Tooling: `npm run chapel:sanity`, a `month-card` state in `mobile:audit2`.

## [0.7.0] - 2026-11-16 (pre-release)

A phone update. On a phone the map now gets most of the screen. The economy and your old saves are unchanged, and the desktop looks the same as before.

### Highlights

- **Phones show much more of the map**: one slim top row (menu, money, stars, guests, speed, more) and one card at a time, so nothing stacks on top of anything else.
- **A bottom tool bar while you build**: the message (cost or why not), Cancel, rotate, Undo, Options and Place sit in one place within thumb reach, with a small ground profile for lifts and pistes. Landscape phones get a vertical bar.
- **The tab row shows when there is more**: a fade and a **>** button at the edge, whole tabs that snap into place, and shorter names (Paths, Pistes) so more fit.
- **What's new, the update card and the welcome-back recap open full screen** on phones, with a big close button, instead of floating over other panels.
- **Rudi's tips and the news** are a small badge and also live in the **...** menu; settings and reports are full-screen sheets with a clear close button.

### Changes

- Phones: the dock tab row has a soft fade and a 44 px `>` button on the side that has more tabs (and `<` once scrolled), scrolls in whole tabs (scroll snap), and uses short labels on narrow screens (Paths, Pistes, Ops); the full name stays the accessible name and the tooltip. The desktop dock is unchanged.
- Phones: What's new, the update card and the welcome-back recap are full-screen sheets (48 px header, 44 px close button, scrolling body, safe-area insets); the recap stays until you close it, and nothing else floats over or under them. A tool that is active holds them back until it ends. Desktop and tablets keep the small card.
- Phones: the month-end and level-up cards stay small and step aside while a sheet or dialog is open.
- Phones: one 44 px top row and one 44 px goal / Rudi / news row replace the stack of cards (top chrome 146 px to 48 px); the map is at least 75 % visible by default and in tool modes on a 412x762 phone (was 23-62 %).
- Phones: while a tool is active only the top row and the tool bar are on screen; messages from the tool appear once (no tooltip, no error toast), toasts that arrive meanwhile wait until the tool ends, critical alerts take the message row.
- Phones: the ground profile is a sparkline in the tool bar; tap it for the full chart above the bar.
- Phones: settings, statistics and the reports are full-screen sheets; Rudi, news, inspectors and drawers open one at a time.
- Landscape phones: a vertical tool bar at the right edge and a message pill at the bottom.

## [0.6.6] - 2026-11-15 (pre-release)

A look-and-motion update. The economy and your old saves are unchanged.

### Highlights

- **Nicer cars and buses**: several body styles, two-tone roofs, snow on the roof that melts in the sun, soft shadows, brake lights, and headlight pools at night.
- **Cows swish their tails and ring their bells**; sheep and goats twitch their ears and tails.
- **Square hay bales and calmer tractors**: tractors drive at a gentle pace, turn corners smoothly and use a gap in the fence.
- **Smoother river meets lake**: no more seam or doubled foam where a river enters a lake.

### Changes

- Nicer cars and buses: seven body styles (hatchback, sedan, SUV, van, pickup, estate, camper), more colours and two-tone roofs, ski boxes, pillars between the windows, snow on the roofs in winter, brake lights, a gentle lean in turns, a driver at the wheel of the bus and a simpler look on Low.
- Cows swish their tails and ring their bells, and twitch an ear now and then (still under reduced motion).
- Square hay bales on some trailers and in the fields, beside the round ones.
- Smoother river meets lake: no more visible seam or doubled foam where a river enters a lake.
- Tractors work at a steadier pace: trips follow the game speed (about 2-3 game hours each, two or three a day) and they drive through a gap in the pasture fence.
- Softer vehicle shadows, roof snow that only sits on roofs and boot lids and melts when a car stands in the sun (and is shed when it drives), brake lights that follow real slowing down, quiet headlight pools at night, and seats and rails visible through the bus windows.
- Calmer tractors: shorter trips, a gentle drive speed (at most about 1.3 tiles a second) and a softer speed-up at 3x.
- Sheep twitch their ears and goats flick their tails, and the swinging cow parts are lit correctly as they move.
- The river mouth blends into the lake without a visible cut line, and the corner where the river bank meets the lake shore is rounder.
- Tractors turn at route corners with a swing instead of a snap, also at 3x; cow bells and tails stop shimmering when you zoom far out; the bus seats and cabin walls are brighter.

## [0.6.5] - 2026-11-13 (pre-release)

A look-and-atmosphere update. The economy and your old saves are unchanged.

### Highlights

- **Tractors work the pastures** in summer: they mow, leave round bales and haul hay home from every Alpine Farm.
- **Fuller cows and a better tractor**: cows with bells and coat patterns, a tractor and hay trailer with more detail.
- **Smoother lake and river banks**, with sky and tree reflections on lakes (Medium and High).
- **Hill shadows and long tree shadows** at dawn and dusk on High.
- **Photographers raise their cameras and flash**, and falling leaves are a little smaller.

### Changes

- Fuller cows with bells and coat patterns: rounder bodies, jointed legs with hooves, proper heads with horns, ears and eyes, a dewlap, udder and tufted tail, a brass cowbell, soft coat patches, and four coats (black-and-white, red-and-white, two browns) with a few smaller calves.
- A better tractor and hay trailer: a curved bonnet with grille and headlights, mudguards, deep tyre treads, a roof visor, a beacon and a farmer in a coloured jacket (red, green or blue tractors, one colour per farm), a slatted hay trailer, a domed hay load with straw strands and wrapped round bales; the exhaust puffs are bigger and last longer.
- Smaller falling leaves: about two thirds of the old size, still easy to see between the trees.
- Photographers raise their cameras and flash: while they shoot at a viewpoint the camera comes up to the face and each shot gives a brief glint (nothing under reduced motion).
- Lighter sky objects on low settings: the jump plane, canopies and hang gliders use simpler models and fewer at a time on Low and Medium (High looks as before).
- Tractors work the pastures in summer: from June to September every Alpine Farm sends one or two tractors with a hay trailer to a flat patch of pasture. They mow two rows, leave round bales, drive home with a growing load and unload; rain and night keep them in the farm. A quiet engine sound is audible only when you are close, and there are none with Atmosphere Off.
- Smoother lake and river banks: on Medium and High the water's edge follows one smooth curve, so lake corners are round, rivers bend without square notches and the bed no longer changes shade tile by tile (Low keeps the simpler look).
- Lakes reflect the sky and trees: Medium and High add a soft sky reflection, a gentle sun glint and a broken reflection of the tree line (orange in autumn); frozen lakes show no reflection.
- Hill shadows at dawn and dusk: on High, hills now shade the ground behind them when the sun is low, and long tree shadows reach into the view from trees just off screen.

## [0.6.4] - 2026-11-12 (pre-release)

A small update about autumn and the website video. The economy and your old saves are unchanged.

### Highlights

- **Leaves fall in autumn**: golds, oranges and reds drift down from the deciduous trees and larches near the camera, and thin out as the snow arrives and in rain.
- The leaves follow the **Atmosphere** setting and the graphics quality, and lie still with reduced motion.
- The website's **30 second trailer** and **90 second film** are re-made with the falling leaves (click to play, no autoplay, nothing loads until you press play).

### Changes

- Leaves fall in autumn: golds, oranges and reds drift down from the deciduous trees and larches near the camera, thinning as the snow arrives and in rain. They follow the Atmosphere setting and the graphics quality (Low shows a few), and with reduced motion they lie still on the ground. The trailer and film show them too.

## [0.6.3] - 2026-11-12 (pre-release)

A small update with one new kind of visitor: photographers who come for the light. The economy only moves a little (a small word-of-mouth bonus) and your old saves load as before.

### Highlights

- **Photographers** are a new kind of guest. They turn up once you have a Viewpoint or a Treehouse, and they like the golden hour and beautiful skies.
- They walk to the best viewpoint, take their pictures and have a hot drink. Good shots bring a small word-of-mouth bonus.
- A new **Golden hour** trophy and a new tip from Rudi go with them.
- You can hear a quiet camera shutter when you zoom in on one at work.

### Changes

- Photographers come for the light: a new guest type that turns up once you have a Viewpoint or a Treehouse, favours the golden hour and beautiful skies, walks to the best viewpoint, takes pictures and has a hot drink. A new Golden hour trophy and a Rudi tip go with them.

## [0.6.2] - 2026-11-10 (pre-release)

A small update about how things look and sound: new planes and canopies, groomers that go around buildings, steadier snow on big screens, and a trailer and a 90 second film on the website. The economy and your old saves are unchanged.

### Highlights

- New **planes, paraglider canopies and hang gliders**: rounder shapes, a spinner and windows on the plane, striped arched canopies with lines and a jumper. The jump plane also takes off clear of buildings.
- **Groomers drive around buildings** instead of through them, and you can hear them working when you zoom in on one.
- **Snow keeps its size** on big monitors and high-resolution screens instead of shrinking to tiny dots.
- Steadier first-person, ride and photo views: far trees no longer shimmer as you move.
- The website has a **30 second trailer** and a **90 second film** (click to play, captions included), plus new pages on playing ski games online and building a ski resort.

### Changes

- A 30 second trailer and the 90 second film on the website: a click-to-play card on the home page with a button for the full film (no autoplay, nothing is requested until you press play, captions included, self-hosted).
- Website: the privacy page says plainly that the Ko-fi widget on the support page (loaded only after you click) may use its own analytics inside its frame; the widget frame is sandboxed. The About and notices wording for the music is clearer (generated with Suno, provided by the project owner).
- Planes take off clear of buildings: the jump plane now picks the end of the Grass Strip with the clearest climb-out, climbs steeply and lands back the way it took off, so it no longer flies through a roof beside the strip.
- Sounds near gondolas, cable cars and funiculars: a soft machinery hum when you zoom in beside a station of a running one.
- Queue and bar crowd sounds: a crowd murmur at busy lift bases and in the village, and a bar chatter under the music next to an open Apres-Ski Bar or Schirmbar.
- Tower clanks as carriers pass: a quiet rattle when a chair or cabin goes by a lift tower close to the camera (rare, never twice within five seconds).
- A groomer sound near working snowcats.
- Snow cannons sound closer: three more recordings play right beside a running cannon, a different one each time it starts.
- Smoother lake and river banks: the shore sand, lake bed and river bed now blend continuously instead of in tile-sized steps.
- Apres bars sway and pulse a little: pennants on a string, a warm glow on the beat (Medium and High, still under reduced motion).
- Clearer tracks and a softer ground shadow for a rare winter sight.
- Smoother planes, paragliders and gliders: a rounded high-wing plane with a spinner, windows, wing struts and wheel pants (jump plane, Altiport), arched striped canopies with lines and a jumper, and a curved hang glider.
- Steadier first-person and free-camera views: the fade between tree detail levels no longer shimmers as you move (a per-tree fade replaces the screen-space dot pattern).
- Snow keeps its size on high-resolution screens: falling snowflakes scale with the render height (large monitors and high-DPI displays) instead of shrinking to 1-2 pixel dots; nothing changes at 1080p or below.
- Snowcats drive around buildings: a night grooming route no longer cuts through lodges, ice rinks or lift stations; tiles under a snow cannon are groomed from the tile beside it.
- Website: clearer pages for people searching for a ski resort tycoon game (a rewritten Ski Resort Tycoon page, a page on playing ski games online and a plan for building a ski resort).

## [0.6.1] - 2026-11-06 (pre-release)

A small update: a few surprises up on the mountain. Nothing in the economy changed.

### Highlights

- A few small surprises up on the mountain. They are rare, they happen in winter, and no spoilers here.
- Two new achievements to find. They stay hidden until you earn them.
- A faint new sound now and then, far away across the snow.

### Changes

- A few small surprises up on the mountain (winter only, rare, harmless; no change to the economy or the balance). Adds one small save module (older saves load as before) and two hidden achievements.
- The surprises got more life: they move, make themselves heard, and bring a small crowd boost for a month afterwards (+10 % arrivals, one in-game month, no stacking). Small new save field (older saves load as before).

## [0.6.0] - 2026-11-06 (pre-release)

The Schirmbar release: a domed bar you can put anywhere on the slope, and a name for your resort. Plus new music, recorded sounds, softer shores and shadows that reach every view. The economy and your old saves are unchanged.

### Highlights

- The **Schirmbar**: a small domed bar you can put right beside a piste or a lift station. Skiers stop for a drink on the way down. It opens in winter and good weather only, and you can close it yourself.
- Your resort has a **name**: pick one in the New Game dialog (or take the suggestion) and rename it any time in Settings. It shows on the Schirmbar banner, in the Year-end report and in photo file names.
- **New music**: the title screen and the game now play a set of songs that fit the season, the time of day and the weather. Next to an open bar the apres-ski songs take over, and small music notes rise from the roof.
- **Recorded sounds**: footsteps, bird calls, bells, wind, rain, thunder and more are now real recordings mixed with the old sounds. If one is missing, the old sound plays instead.
- Sun shadows on the High setting now fall on buildings, trees and paths, and also work in the ride, photo and walk views.
- Smoother lakes, rivers, rocks and shrubs, rounder cabins and buildings, a steadier title screen camera, and no more shimmer at the foot of lift towers.

### Changes

- Probably fixed a faint, frequent beep or honk (not confirmed by ear yet). A game hour lasts only 6 seconds, and the village church struck its bell every hour in the daytime near any building; the bell is a short, dense recording that sounds like a honk. Measured at speed 3: 18 to 50 strikes a minute (now 2 or 3). The recording is retired (the soft synthesised bell is back), the chime sounds at most once a minute, with at most 2 strikes, and only when the camera is really in the village. The chairlift squeak recording now plays at most once every 12 seconds (it used to be up to about once every 3) and not on lift events, the rail crossing bell is heard only close to the spot you look at, and the night bird is rarer. `__slope.audio.log(true)` prints every ambient sound with its source (id, sample or synth, gain) so you can match a sound you hear to a line; `npm run audio:census` measures a busy resort (`docs/playtest-audio.md`).
- Music airtime: a song that is playing is never replaced by a storm, night or festival change before it has played 30 seconds (Next track still works at once), and a bar song stays for at least 10 seconds (the first cut was 30, which was too long for a bar song). The apres-ski music now starts only slightly closer to the bar (about 12 tiles when zoomed in, was 17) and hands back at about 17 tiles (was 19).
- Fixed the Magic Carpet looking like a broken blue trough on a slope: the model was a rigid flat mesh seated on the lowest corner, so on a real slope (up to 3 units of rise over its 6 tiles) its high end sank into the snow. It now lies on the best-fit plane of its footprint (pitch and roll, also on the placement ghost) and its side walls are lower (`gentleSeat` in `src/sim/PlaceBuilding.ts`, regression test `tests/render/magicCarpetSeat.test.ts`, `scripts/shots/carpet-slope.ts`). Render only: no sim, save or golden change.
- Credits: the About dialog and the audio README now say "Sound recordings: CC0, mostly from Freesound"; the three files whose source page is not recorded are listed as Freesound (CC0).
- Sound effects and ambience now mix recorded CC0 / public-domain samples with the sounds made in code (`public/audio/sfx`, 88 small mono mp3 files, 7.5 MB, every file credited in `public/audio/README.md`): footsteps on snow, gravel, grass, wood and stone, bird calls, bells (church, cow, sleigh, level crossing, lift opened), wind and rain, brooks and rivers, the crowd, lifts, snowcat, helicopter, campfire, avalanche, plus new distant thunder in storms and a snow cannon hiss. The recordings load after the first click and are kept for offline play; until a recording is loaded, or if it fails, the old sound plays. Add `?nosamples=1` to the address to hear only the made-in-code sounds. Credit: "Music: generated with Suno. Sound recordings: CC0."
- All the music is now a set of tracks generated with Suno and provided by the project owner (`public/audio`, 19 mp3 files, 37 MB after one re-encode to about 115 kbps; credit "Music: generated with Suno."). They replace the procedural music: the title screen plays Seasons of Management (the title theme) and Seasonal Menu; in the game a track fits the season, time of day, weather and festival (a winter morning pair, a busy winter day, snow, dusk, a calm and a chill night track, a summer pair, an autumn pair, a storm, a festival), alternating and never repeating straight away; next to an open Apres-Ski Bar or Schirmbar four apres-ski songs take over from the game music, as before. Tracks only change when the situation has held for a while: most changes wait for the playing track to end, a storm, nightfall or a festival fade a new track in. The default music level is 3 dB lower (loudness targets in `src/config/audioMusic.ts`; the slider range is unchanged). Pause, mute, a hidden tab and the bar hand-off stop the track and resume it where it was. The service worker caches a track the first time it plays (not precached; up to 37 MB per build version); offline without a cached copy the music is silent. The Music style selector is gone (Music on / off, the volume and Next track stay), and so are the generators, `npm run audio:export`, `audio:render` and `audio:crosscheck`. New: `npm run music:e2e`. The sound effects and the ambience are still generated in code (`docs/audio.md`, `docs/playtest-audio.md`).
- The music is another 1.2 dB quieter (the Music slider at 16 was still too loud, 14 felt right: 20 log10(14/16) = -1.16 dB; loudness targets -21.2 LUFS for game and title music, -19.2 for the bar songs; slider range and default are unchanged, so every slider position sounds a little softer; `docs/audio.md` "Default level").
- An open Apres-Ski Bar or Schirmbar now shows where the apres-ski music comes from: a few small music notes drift up from its roof and fade, popping gently on a 125 bpm beat. One shared instanced layer (one draw call), only while the bar is open and serving and the camera is close, 2 / 4 / 6 notes per bar on Low / Medium / High, three still notes with Reduce motion, nothing when closed (`src/render/ApresNotes.ts`, `docs/audio.md` "Bar music notes").
- The title screen registers the service worker too, so a first-time visitor who only sees the title gets the menu music cached from the first visit (it plays offline on the next one). The update card still comes from the game page (`docs/pwa.md`).
- **Schirmbar (M7.8, `docs/schirmbar.md`)**: new building in Services, 2 x 2, $1,500, $5 a day, unlocks at resort level 2 (Sandbox: from the start). It needs no road, footpath or power and may stand beside a piste or a lift station (never on a piste tile or in water). Winter only, 10:00 - 17:30; it opens on clear, cloudy and light-snow days and closes in a storm, heavy snow, rain, high wind or fog ("Closed: storm" and so on on its card), out of season, and when you tick **Closed** in the card. Skiers within three tiles stop on about one run in four for a $6 drink (a little happier and less tired; at most 60 drinks a day, once per run, no randomness), and it counts as a bar for the apres-ski music (open, in hours, zoomed in). Look: an eight-sided glass pavilion with a yellow and white striped roof, a golden finial, a Bavarian flag, a red banner with the resort name, a counter with stools and guests, string lights that glow at night, high tables and a ski rack; shuttered with the roof pulled down when closed (about 1,980 / 940 triangles). Rudi suggests one in winter; new guide page "The Schirmbar & your resort's name"; `npm run schirmbar:sanity`. The `progression` part of the staff golden moved (new unlock row), nothing else (`docs/balance.md` "M7.8").
- **Resort name**: a Resort name field in the New Game dialog (seeded default picked from a curated list, such as Alpenglow or Val Clair, dice for another, 24 characters at most, plain text), Settings > Gameplay > Resort name to rename, saved in the save (an older save gets its seed's default), shown in the HUD level tooltip, the Year-end report and as the Photo mode file name. It lives in an observer save module, so no balance or hash change.
- Calmer title screen + pylon foot (render only, no sim / save / balance change; real-GPU report): the title camera follows its shots with critically damped springs (no velocity jump at a cut or when a followed skier turns, a slow look height instead of the bumpy tile-edge ground height, posed in the same frame as the zoom), the title demo refreshes its cached sun shadow at most ~5 times a second (was ~10; fewer frame-time hitches), and lift tower footings are small plinths that stand a little above the ground (a footing level with flat snow could z-fight and shimmer at the pylon foot). New `npm run title:camera` / `npm run flicker:tower` measurement scripts, docs/flicker.md + docs/shadows.md.
- Smoother sun shadows (High quality only, render only, no sim / save / balance change): guests, lift carriers, vehicles and animals now cast their shadow every frame instead of ten times a second (the buildings, towers and trees are cached in a static depth map that is only redrawn when something changed, and the moving casters are drawn on top of a copy of it), the forest shadow fades out gradually in heavy scenes instead of switching off in one step, the shadow window grows in finer steps and the sun direction in 0.25 degree steps; shadow memory 20 -> 24 MB; new `npm run shadow:stability` / `shadow:cost` (docs/shadows.md "Static cache + dynamic pass").
- Graphics pass 5 (render only, no sim / save / balance change): lake and river shores lose the dark corner notch (sand / bank colour instead), get a sandy-to-deep depth gradient with a wet-sand edge and a soft foam line, and a free-form wobbling outline; village shrubs and hedges are lumpy and wear winter snow caps; close-up rocks are smooth grey bedded boulders with patchy moss; the Altiport plane is larger on a dark apron with red wing tips.
- Graphics pass 3 (render only, no sim / save / balance change): close-up (ride / walk) conifers get drooping scalloped whorls, crowns and boulders are rounder; cable-car and funicular cabins are lofted rounded hulls with a curved glass band, the near gondola interior has rounded cushions; concave pond / lake shoreline corners are rounded in the drawn edge only (sim tiles untouched); cow, sheep and goat have sturdier legs and the sheep a bigger head; the reservoir rail now follows its berm; snow hills (Kids Ground, snow cannon) no longer read as igloos; dusk and dawn sun shadows are shorter and fade with the real sun height. Shadows on buildings / trees and in ride / photo / walk views were done afterwards (lane F).
- Graphics pass 4 (render only, no sim / save / balance change): the dark lake bed no longer shows square corners outside the rounded water (the bed colour is masked by the per-vertex water share and fades into a sandy band; river beds round their bends the same way); the Altiport plane gets a propeller disc, livery stripe, windows, gear legs and a taller fin and is parked where it can be seen; Kids Ground mound, snowman, snow-cannon pile and the Ice Rink surface are seamless (no lilac tint, no brick or paving pattern); a floating Small Hydro penstock and a Tackle Hut with 1-unit-wide shutter slabs are fixed. Lake corner notches: fixed in pass 5. (Shadows on buildings / trees and in ride / walk views: done in lane F).
- Graphics pass 5 (High quality only, render only, no sim / save / balance change): buildings, lift stations, vehicles, guests, props, rocks and trees now receive the sun shadow map (shade on paths, tree-on-tree and building-on-building shade, trees at 55 % strength to keep the canopy calm), and the sun shadows also work in the ride, photo and walk views (one camera-centred window, about 50-90 tiles, fades at its edge). Low and Med are unchanged (same shader programs, same draw calls); the shadow pass stays separate from the main frame. Details and numbers: `docs/shadows.md`, `docs/graphics-m8.md` (lane F).

## [0.5.1] - 2026-11-03 (pre-release)

Smoother lifts, sound that follows the camera, and a Support page. Nothing in the economy or the saves changed.

### Highlights

- Smoother bubble chairs and gondolas: rounded hoods and cabins, curved glass and one-piece hangers.
- Rounder Altiport, Beach, Kids Ground, Reservoir, Ice Rink and Tourist Office, plus a hood over the chair bullwheels and a turned village fountain.
- An open Apres-Ski Bar plays a quiet polka when you zoom in close to it.
- Birds are quieter and come forward when you zoom in; streams and rivers babble or rush when you are beside them.
- A Support page with a Ko-fi link; nothing is loaded from Ko-fi until you click.

### Changes

- Sound follows the camera: the Apres-Ski Bar now plays a quiet procedural polka (oompah bass, accordion, handclaps, glass clinks, crowd murmur) when you zoom in close to an open bar, and the game music dips a little while you listen; birds and other nature sounds are quieter in general and come forward only when zoomed in; streams and rivers now babble (or rush, over rapids) when you zoom in beside them and go quiet under winter ice. Everything follows the ambience volume and mute. Tuned by numbers, not by ear: levels are in `src/config/audioProximity.ts`.
- Support now points to Ko-fi (`https://ko-fi.com/slopetycoon`) instead of GitHub Sponsors: website header, footer, About, landing, the game's About dialog and menu footer. New `/support/` page with a click-to-load Ko-fi widget (nothing is requested from ko-fi.com until you click); the privacy page explains it.
- Graphics (render only, no save or balance change): the bubble chairlifts and gondolas are much smoother. Bubble chairs get a swept, rounded smoked-amber hood, a one-piece arched hanger, a rounded footrest bar and ski holders; gondola cabins are lofted rounded-rectangle hulls with a tapered lower shell, a branding stripe, a curved glass band all round, a roof pod and a curved hanger arm. Also rounder Altiport (plane, tower cab, arched hangar), Beach (domed parasols, palm), Kids Ground, Reservoir, Ice Rink (boards follow the oval), Tourist Office, a hood over the chair6 / bubble station bullwheels, a lathe-turned village fountain and smoother carnival and racer figures.

## [0.5.0] - 2026-11-03 (pre-release)

The "smoother look" release (milestone M8): rounder buildings, lifts and vehicles, softer animals, a layered rock edge around the map, soft shorelines, and real sun shadows on the High graphics setting. Nothing in the economy or the saves changed.

### Highlights

- Smoother animals: deer, ibex, foxes and the rest have rounded bodies, tapered legs, horns and ears instead of boxes and sticks.
- Rounder buildings, lifts and vehicles: vaulted hotel canopies, a barn with a gambrel roof, round rails and tower tubes, curved lift station roofs, rounder cars, buses, trains and the snowcat.
- A new set of lift icons in the Lifts drawer: each family (T-bar, fixed and detachable chairs, bubble chairs, gondola, cabin, funicular) has its own picture.
- The edge of the map is a layered rock cliff with ledges and a grassy lip, and drawn rivers and ponds have soft, rounded shorelines instead of tile steps.
- Real sun shadows on the High graphics setting, and a soft contact shadow under buildings, towers and forests on every setting.

### Changes

- **Render only (M8, `docs/graphics-audit.md`, `docs/graphics-m8.md`)**: no sim, save or balance change, goldens unchanged. Draw calls in the main pass are the same as 0.4.0, the iso triangle count is within +5 % on Medium / High and not higher on Low, and the JavaScript grew by 11 kB gzip.
- **Sun shadows (`docs/shadows.md`)**: High renders trees, buildings, lift towers and stations, guests, vehicles, animals and props into a sun depth map that the terrain receives. The map follows the camera in whole texels so shadows do not swim, refreshes at most 10 times a second, fades at dusk, is gone at night and is softer in bad weather. Large 256 maps drop the tree shadows at wide zoom to stay light.
- **Contact shadows** are about 45 % stronger on every setting (a change to the ground mask the terrain already had: 0 extra draw calls).
- **Conifers and crowns**: drooping tiers with a turned whorl per tier, rounder deciduous crowns, boulders with strata and per-rock proportions, at the same triangle count as before. Guests got a scarf.
- **Buildings and lifts (lanes A and A2)**: round tube, tyre, drum, dome, barrel and windsock helpers, window glazing bars, eave brackets, round crossarms with struts and caps, bullwheel hoods, smooth boarding ramps, round footings, a mid-station canopy; hotels with a vaulted canopy and a pool ladder and board, the farm barn with a domed silo, the Ranger Station, Snowscooter Base, Toilets, Snow cannon, Launch ramp and Coffee Stand reworked.
- **Vehicles**: smoother car lofts with wheel arches and mirrors, coach doors and hatches, train doors and roof pods, an ellipsoid helicopter, a rounded snowcat.
- **Lift drawer icons** are drawn per family, with an inline vector fallback and thumbnails that render on demand.
- **Low graphics**: tree density 0.55 -> 0.52 so that Low is not heavier than 0.4.0 even with the new detail.
- Tooling: `scripts/shots/m8-perf.ts`, `m8-share.ts`, `m8-calls.ts`, `m8-audit.ts`, `m8-montage.ts`, `m8-baseline.ts`; `npm run flicker` takes `--quality low|med|high`.

## [0.4.0] - 2026-11-02 (pre-release)

The "more to do" release (milestones M7.3 and M7.4): sleds and an alpine coaster, pizza and bread in the village, a Tourist Office, jumping and gliding from a grass strip, and a proper Carnival.

### Highlights

- Sled runs: paint a gentle toboggan track from a Sled Rental hut in winter, and families, couples and school classes will ride it. A gondola or a detachable chair can carry the sleds back up.
- An Alpine Coaster for summer: lay the rail on steeper ground, run it from its own station, and sell a ride.
- A Pizzeria for families, a morning Bakery that makes nearby lodgings a bit nicer, and one Tourist Office per resort that brings in a few more guests.
- A grass strip with a Skydive Centre, plus a launch ramp and landing field for hang gliders and paragliders. They only fly by day in clear weather.
- The Carnival (6 to 11 February) has a parade of masked guests along a village street, brass music and a bit more spending in shops and restaurants.

### Changes

- **More buildings (M7.4, `docs/m74-buildings.md`)**: a **Pizzeria** (a $9 meal for families and budget guests, wood-oven smoke), a morning **Bakery** (06:00 - 12:00, a small Facilities bonus for lodgings within 9 tiles), one **Tourist Office** per resort (always +6 % arrivals, level 2) and the sky: a cheap **Grass Strip** with a **Skydive Centre** (tandem jumps, a small plane and canopies; level 3, no Altiport needed) and a **Launch Ramp** with a **Landing Field** for hang gliding and paragliding (level 2). Everything flies by day in clear weather only. Rudi suggests the Tourist Office.
- **Carnival (M7.4, `docs/festivals.md`)**: the Winter Carnival is now the **Carnival**, starting 6-11 February so Shrove Tuesday is its last day. It needs a village street (6+ road or footpath tiles), shows a parade of masked revellers with a brass horn from 10:00 to 16:00, dresses about one guest in five in a costume, has a very quiet brass band, three news items, a Rudi tip in January, the **Carnival Week** campaign and the **Masked Mountain** achievement. Restaurants and shops sell 5 % more while it runs. No fireworks, no confetti. Old bookings keep working.
- **Sled runs, Alpine Coaster and the Sledder (M7.3, `docs/sled-runs.md`)**: paint a one-tile **Sled run** (Pistes drawer, $22 / tile, gentle gradient only: "Too steep for sleds" / "Too flat: sleds stop") from a **Sled Rental** hut (level 2, winter, $12 a ride, a departure every hour, 8 sleds), or lay an **Alpine coaster** rail ($85 / tile, steeper ground allowed) from an **Alpine Coaster** station (level 3, summer, $18). New layers `Sled` 16 / `Coaster` 32 in `Networks.layers` (no save-format bump), never on a piste or trail. Gondolas, cable cars and detachable chairs `carriesSleds`: a lift joining both ends halves the ride. New guest type **Sledder** (index 12; other types ride too through the tour appeal). Advisor `tour.sled`, `npm run sled:sanity`. Tests: `sledRuns`, `sledTool`, `sledRunView`.
- **Suggest a run** now connects to a lift: it starts at a lift's top station (lifts without a piste first) and runs down toward the base, the advice names the lift, and with no lift it asks you to build one first.
- Website and docs copy: plainer wording on the landing page and landing pages (what you do in the game instead of slogans), no time claims, no "generated from a seed", the About sentence reworded, and a new hero screenshot with a busy village. A larger voice test (`tests/repo/voice.test.ts`) now covers the site, CHANGELOG, README and the main in-game strings.

## [0.3.3] - 2026-11-02 (pre-release)

The phone release (milestone M7.5): on a phone the panels used to cover the map. Drawers, inspectors and Rudi's advice are now bottom sheets that open small and stay out of the way, the top bar and the HUD are one row each, and the cards step aside while you build. Desktop looks exactly like 0.3.2 (checked pixel by pixel), tablets keep their drawers.

### Highlights

- Phones show the map: drawers are small bottom sheets with a grab bar. They open at a low peek, drag up for more, and fold to the bar once you pick a card, so the ghost stays visible.
- A one-row top bar with a ... button for the rest, a one-line HUD strip (money, stars, guests) with an arrow for the date and weather, and one row of speed buttons.
- While you build or paint, the goals, news and Rudi chips step aside; while you drag the map the cards fade out and return when you let go.
- Inspectors, Rudi's advice and the news list are sheets too: first lines at a glance, pull up for the rest. Toasts are small, one at a time, above the dock.
- Landscape phones get a side sheet; tablets keep their drawers, capped at about 40 % of the height. The map is at least half the screen in every default state.

### Changes

- **`st-sheet`** (`src/ui/components/StSheet.ts`, `docs/mobile-ui.md`): a bottom / side sheet with peek, half and full snaps, a 44 px grab bar, fling and snap, scroll chaining with its content, keyboard (arrows, Home / End, Escape) and ARIA, a height remembered per sheet, safe-area insets and no animation under reduced motion. It is a plain passthrough wherever the phone media query does not match, so desktop and tablets are not touched. Used by the dock drawers, the five inspectors, Rudi's advice and the news panel.
- **Phone layout** (`<= 520 px` wide or `<= 520 px` high): the top bar keeps Menu, Photo, Statistics, Save, Settings and a `...` overflow (Rotate, Walk, Graphics, `?`, Install, Offline); the HUD card is a one-line strip with a 44 px expander (folds back after 8 s); the speed control is one row of icons; the goals card is capped at about 22 % of the height when open; the tool status line is hidden; toasts show only the newest one, above the dock row.
- **Tool-first and drag fade** (`html[data-toolfirst]`, `html[data-camdrag]`, `TouchController.onDrag`): cards hide while a placement, lift or paint tool is active and fade (opacity only, no layout shift) while a finger drags the map.
- **Tablets** (521 to 1099 px wide): the drawers are capped at 40 to 44 % of the screen height.
- **QA**: `npm run mobile:audit` (the map-visible share per panel and viewport at 390x844, 844x390 and 768x1024; asserts >= 50 % in every default state and >= 40 % with a drawer at peek and a tool active; the numbers are in `docs/mobile-ui.md`), `npm run desktop:diff` (the desktop UI at 1280x800 pixel by pixel before / after: 0 differing pixels), the touch end-to-end scenarios were updated for sheets (drawer "tucked away" = folded to its grab bar, a swipe up grows the sheet) and now pick the real map canvas (the sky canvas from 0.3.2 had made the `page` group read the wrong element). Real-device checklist: `docs/playtest-m75.md`.
- **The black run is now an optional bonus goal** (owner request): *Open a black run* no longer blocks the *Regional name* chapter, so Level 6 and the goal chain no longer depend on painting a black piste. The chain is now 19 goals; the black run keeps its $3,000 grant as a bonus goal. Old saves load fine: a finished black run stays finished. See `docs/goals.md`.
- **Docs and guide**: `docs/mobile-ui.md` (new), `docs/touch.md`, `docs/ui-kit.md`, AGENTS.md (the sheet rule), the guide page *Touch & tablets* (phone layout, sheets, new screenshots).

## [0.3.2] - 2026-11-01 (pre-release)

The Atmosphere release (milestone M7.0): the valley now has weather you can see. Fog sits in the valley on some mornings, a few sunrises and sunsets are properly pretty, the night sky has stars and a moon that waxes and wanes. It is all drawing only, so nothing about the economy changed. The same release carries the owner's decisions on the M7.1 playtest and the website work of M7.2.

### Highlights

- Valley fog and inversion mornings: on roughly one cold morning in six a fog bank fills the valley while the summits stay clear, and it burns off by late morning (the clock chip says "fog").
- Special sunrises and sunsets, about one in four, not every day: a warm sky and pink alpenglow on the snowy summits for a while; plain days stay plain.
- Stars and a moon with real phases over about 30 days at night, plus soft cloud shadows drifting over the slopes by day.
- Dawn mist over lakes, sparkling frost on cold clear mornings and, rarely, a rainbow after rain; Photo mode suggests the right scene (Golden hour, Foggy valley, Frosty morning, Starry night) only when the day offers it.
- Settings > Graphics > Atmosphere: Off, Low or High. Off looks exactly like 0.3.1, and reduced motion keeps everything still.
- A new website: five landing pages, a devlog with a post for every release, and a calmer landing page; Challenging is also about 30 % tighter and Rudi has new tips.

### Changes

- **Atmosphere** (render only, `docs/atmosphere.md`): ground-hugging **valley fog** with inversion mornings and a burn-off, **special-sky days** (about 27 % of sunrises / sunsets: warm grade, alpenglow on the summits for about 40 minutes), **stars and moon phases** (a 30-day cycle, visible in ride, walk and photo views), **cloud shadows**, **dawn mist** over lakes, **frost sparkle**, a rare **rainbow**, and a HUD "fog" suffix on the clock chip. **Settings > Graphics > Atmosphere** Off / Low / High (saved with the settings; Off is the 0.3.1 look). Everything is driven by the day number and the weather, never by the sim's Rng, so same seed + inputs still give the same `stateHash`. Buildings, guests and animals stay crisp inside a fog bank. Reduced motion freezes drift and twinkle.
- **Photo mode**: the Scene section offers *Golden hour*, *Foggy valley*, *Frosty morning* and *Starry night* only when the current day supports them; the saved PNG includes the stars, moon and fog.
- **QA tools**: `__slope.atmos.force({...})`, `.level()`, `.state()`, `.suggestions()`; `npm run flicker -- --atmos off|low|high`. Playtest checklist: `docs/playtest-m70.md`.
- **Challenging is about 30 % tighter than Normal** (`DIFFICULTY.challenging`): loan interest x1.2 -> x1.4, upkeep x1.15 -> x1.2, wages x1.15 (unchanged), arrivals x0.93 -> x0.85, price sensitivity x1.15 -> x1.35, start cash x0.75 and incidents x1.4 unchanged. The default bot's year-2 net is now about 70 % of Normal on 64 / 128 (was 80-90 %) and Challenging stays profitable in years 2 and 3 on 64 / 128 / 256 with every summer above zero and no bankruptcy. Relaxed and Normal are untouched. The New Game card and the guide describe it; the balance suite asserts the bands and the ratio (`docs/balance.md` "M7.2").
- **Rudi tips for the optional extras**: `heli.rescue` (Helipad, when serious cases are reached late), `trees.nursery` (Tree Nursery, more forest felled than planted), `eco.recycling` (Recycling & Compost Centre, sustainability is the weakest area), `energy.more` (Wind Turbine / Small Hydro / Solar Plant / Biomass Heating once a first generator stands and the grid offset is far from its cap). Restrained: each fires once for a real problem, is dismissible, never for a locked item and never builds (Show me opens the Buildings drawer on it). They left `OPTIONAL_EXTRAS`; each has an advisor test case and a scenario.
- **Food buildings audited** (`npm run analysis:food`, `docs/economy-audit.md` "Food buildings"): extra cafes, huts and lodges add no income (guests share the same meals) and each one costs its upkeep, so spamming them always loses money; nothing was retuned. New Rudi tip `food.surplus`: "You have more food buildings than guests can use" when the least-used cafe / hut of three or more dining places serves under 10 % of its seats on winter days. A new moving average of guests served per day (`AttractionStats.recent`, optional, old saves load) feeds it; a balance test asserts that extra food buildings lower the net.
- **Website SEO and a less AI-looking site (M7.2, site only)**: unique titles and descriptions everywhere (new landing title, `seo:` title overrides for four guide pages), JSON-LD for the landing page, landing pages, FAQ and devlog posts (FAQPage text is rendered from the same data as the visible FAQ), a "Read more" footer column and sitemap `lastmod` for every page. See `docs/seo-research.md` section 12 for the status per recommendation.
- **Five landing pages**: `/ski-resort-tycoon/`, `/games-like-ski-resort-tycoon/`, `/how-ski-lifts-work/`, `/browser-tycoon-games/` and `/summer-mountain-resort-game/` (`site/landing/*.md`, own social cards, `tests/site/landing.test.ts`).
- **Devlog**: `/devlog/` with one post per released version (0.1.0 to 0.3.1) generated from this CHANGELOG, hand-written intros in `site/devlog/intros.json`, an Atom feed at `/devlog/feed.xml`, and a test that fails when a released version has no post.
- **Landing page redesign**: the numbers strip, the card grids and the crossfade hero are gone; a screenshot-led hero, an editorial layout, a pull quote from the About story, dev-note captions and a "Things I like / Things I'm still fixing" list. Copy edit across the site and `tests/site/voice.test.ts` (banned AI-isms).
- **Docs**: `docs/playtest-m72.md` (review checklist, Search Console steps), `docs/outreach-drafts.md` (draft posts for the owner to publish himself), `site/README.md`.

## [0.3.1] - 2026-10-31 (pre-release)

The consistency pass (milestone M7.1): every building, lift, campaign and guest type was checked by one data-driven test, the placement rules were audited against the docs and the guide, every building got an ROI number, and the dead ones were fixed. The report is `docs/economy-audit.md`.

### Highlights

- Shops now earn money: guests stop for a souvenir, so a first Shop pays itself back in a few months (it used to earn almost nothing).
- Fairer prices and busier buses: the Après-Ski Bar now pays for itself, the Shuttle Bus Depot no longer swaps your families and couples for budget crowds, and the Wind Turbine makes more power.
- Every building says what it needs in one order ("a footpath, road, hiking trail or piste next to it") on the card, the ghost, the inspector and in Rudi's tips.
- A new Building reference in the guide lists every building with price, upkeep, what connects it, where it may stand, its season and when it unlocks; the Buildings page now describes the seven real drawer tabs.
- The Mountain Hut and the Après-Ski Bar finally have an icon and a description in the Buildings drawer.

### Changes

- **Building contract test** (`tests/repo/buildingContract.test.ts`, `scripts/analysis/contractLib.ts`, `npm run analysis:contract`): one data-driven check of all 60 buildings, 12 lifts, 15 campaigns and 6 guest types: icon, description, mesh within budget, height entry, price, upkeep, an explicit unlock decision (`UNLOCKS` or the new `ALWAYS_AVAILABLE` with a reason), access wording, info card, guide mention, advisor / goal / tutorial touchpoint, a real placement and the 50 % demolition refund. It found 17 gaps; all are fixed or listed with a reason, the allow-list is empty.
- **Access / placement audit**: the rules table in `docs/placement-rules.md` is now generated from config (`npm run docs:rules`, stale-checked by a test); the Not-connected reason uses one canonical order (footpath, road, rail line, hiking trail, piste) and the info card uses the same sentence; ghost tips are tested against the rules; stale lines in the doc and the guide were corrected (`docs/economy-audit.md` section 2).
- **Economy fixes** (each with its reason in `docs/economy-audit.md` section 5): Shop souvenir stop score 0.2 -> 0.45; Shuttle Bus Depot passengers use the normal guest mix; Après-Ski Bar price $10 -> $18 and upkeep $28 -> $24; Wind Turbine rated output 2.4 -> 3.4. Bot economy within ±5 % of the 0.3.0 numbers; goldens re-recorded (`docs/balance.md` "M7.1 re-record").
- **ROI sandbox** (`npm run analysis:roi`): every building added to a standard resort for a year, five seeds, with standard errors: net per year, payback, happiness and rating deltas, and flags for never-profitable, absurdly profitable and dominated buildings.
- **Bot variants**: `Bot` option `content: 'all'` (default off) builds every catalog building over three years; the balance suite asserts all 60 types, and checks profit-by-year bands, summer survival and bankruptcy for Relaxed / Normal / Challenging (`npm run analysis:difficulty`).
- **Docs**: new `docs/economy-audit.md`, `docs/playtest-m71.md`, index entries, the guide's Building page and a generated Building reference, version 0.3.1.

- **Road overpass**: with the Crossings toggle on Bridge, a road stroke over a straight rail line now builds a raised overpass with ramps (7 or 9 tiles, $900 + $150 per tile, needs free tiles beside the rail, refuses *No room for the ramps* / *Too steep*) instead of a level crossing: cars drive over the deck, trains pass underneath, nobody waits; the level crossing stays the default. The advisor suggests it for roads with long waits (`docs/crossings.md`).
- **Licence**: Slope Tycoon is now proprietary, all rights reserved (source available to read on GitHub, not open source); new `LICENSE`, `"license": "UNLICENSED"`, footer, About, Privacy, README and `THIRD_PARTY_NOTICES` wording.
- **Docs**: new `docs/README.md` index of the developer docs by area; `docs/deploy.md` licence section updated; the Highlights sections of 0.2.0 and 0.1.0 added below.
- **Seniors walk slower**: Senior guests move at 0.82x the normal pace on foot (walking, hiking, footpaths); skiing is unchanged (`docs/guest-types.md`). The bot economy stays within +-5 % (`docs/balance.md` "Phase 6 polish check"); the staff golden and the year-report snapshot were re-recorded for it.
- **Petting zoo feeding**: visitors can buy a $2 scoop of feed at the gate (kids and families nearly always, other guests rarely), the visit is a little happier, and the animals walk to the front fence while guests are inside; the inspector counts the scoops (`docs/petting-zoo.md`).
- **Mid-station lamps glow at night**: the two lamp heads of a mid-station light up with the same night uniform as the building windows, no extra draw call (`docs/mid-stations.md`).
- **Rental stock**: every open Rental holds 30 skis and 16 boards; Snowboarders take boards. A shortage turns guests away, shows in the inspector ("Gear out: ...") and raises the new advisor tip *Out of rental boards / skis* (`docs/rental.md`).
- **Bonus goals and trophies**: five optional bonus goals (Open a petting zoo, A summer for families, Three viewpoints, A stop on the way up, Boards for the park crowd) that never gate anything, and eight new trophies: First raft, Source to sea, Concert night, Scenic route, Green travel, Powder day, Suite life, Summer share (48 trophies in all; `docs/goals.md`, `docs/achievements.md`). The Trophies guide table is generated from the config.

## [0.3.0] - 2026-10-31 (pre-release)

Mountain concerts and the end of Phase 6 (milestone M6.7). Phase 6 added rivers, summer content, hotels, winter adventures, mid-station lifts and now concerts over 0.2.2-0.3.0; the summary is in `docs/phase6-status.md`. Changes since 0.2.9: the Mountain Concert and the Snow Concert, a guide section for them, and a stale-statement sweep of the guide and the landing page.

### Highlights

- Mountain concerts: a summer Mountain Concert (1-10 September) and a winter Snow Concert (1-15 March), booked next to the Summer Music Festival once you own a gondola or cable car.
- A real stage with truss, speakers and a crowd near your best viewpoint, lit by soft light cones that sway at night, with a very quiet band and crowd murmur close by.
- Everything since rivers: dig rivers, build a campground, a petting zoo, quads, rafting and fishing, two hotels with a steaming pool, sleighs, snowshoes and scooters, mid-station gondolas and a new six-seat chair.
- New guests for every season: mountain bikers, anglers, seniors, school classes, snowboarders and ski tourers, each with a campaign to match.
- Backcountry routes with an avalanche danger from 1 to 5, and bridges and level crossings that make the valley work.
- The player guide and the landing page were re-read end to end for the new content.

### Changes

- **Mountain Concert** (Phase 6 Task 41, `docs/festivals.md`): two new bookable events next to the Summer Music Festival (which stays): the **Mountain Concert** 🎸 (summer, 2 days, start 1-10 September, $9,000, x1.25 arrivals) and the **Snow Concert** 🎿 (winter, 2 days, start 1-15 March, a late-season spring-skiing concert). Both need level 3, 3 stars and a **gondola or cable car**; the Events panel shows the reason when they are locked (with a Show me to the Lifts drawer) and the next possible full date when they are not.
- **Concert stage**: a stage with truss, speakers, a backdrop, a banner with the festival name, a barrier and a crowd, set up near the best anchor (a mid-station plaza, a viewpoint, a gondola / cable car top, else the base station / village / lodge) on free, flat, tree-free ground. Light cones (additive, translucent, no real lights) sway gently at night (still with reduced motion); summer has bunting and flags, winter a snow roof, warm lamps and heaters. View only, removed after the event, 1 extra draw call. The summer edition ends with one modest firework (never with Feedback Off); the winter edition has none.
- **Concert sound**: a very quiet distant music bed and crowd murmur (ceiling 0.04) while a concert runs and the camera is near; it follows the ambience volume and mute.
- **Rudi** suggests a concert when you own a gondola or cable car and one can start within about six weeks. The Events panel gets a Show me for a running concert.
- **Docs and site**: the Events page covers both concerts (dates, prerequisites, what you see and hear), with two night screenshots; calendar line, glossary and landing page updated; `docs/phase6-status.md` (what shipped, what was deferred, known gaps) and `docs/playtest-m66.md` (final Phase 6 playtest checklist).
- **Version**: 0.3.0 (pre-release, never 1.0 until the owner says so).

## [0.2.9] - 2026-10-31 (pre-release)

Winter adventures and the backcountry, the fifth content wave of Phase 6 (milestone M6.5). Changes since 0.2.8: a Sleigh Stable, a Snowshoe Hut and a Snowscooter Base, paintable backcountry routes with an avalanche danger from 1 to 5, Snowboarder and Ski tourer guests, and the Powder Hounds campaign.

### Highlights

- Three winter tours: a horse-drawn Sleigh Stable with quiet bells, a Snowshoe Hut with guided walks, and a Snowscooter Base with a roaring convoy.
- Backcountry routes: paint a ski-touring route with flag poles, and watch its avalanche danger from 1 (Low) to 5 (Very high) in a new route inspector with a danger rose.
- Routes close themselves when the danger reaches 4 and reopen when it settles; you can override with a confirmation, and a Ski Patrol Hub keeps the danger down. Nobody ever dies, buried guests are injuries.
- Two new winter guests: Snowboarders in purple who hate flat catwalks, and red-shelled Ski tourers who skin up your routes.
- Powder Hounds, a new campaign for tourers and riders that pauses while every route is closed, and a retargeted Snowboard Park Jam.
- Two new guide pages: Sleighs, snowshoes & snowscooters, and Backcountry & avalanche danger.

### Changes

- **Winter tours** (Phase 6 Task 31, `docs/winter-tours.md`): a Sleigh Stable ($25: a horse-drawn sleigh with six seats and quiet bells on a road or footpath), a Snowshoe Hut ($15: guided walks of eight along a hiking trail, cancelled by storms and unstable snow) and a Snowscooter Base ($45: six scooters on a road, footpath or trail, never a piste; scares wildlife and costs a little sustainability, shared cap of 3). All winter only, career levels 2 / 2 / 3, with an advisor hint and `npm run winter:tours`.
- **Backcountry routes** (level 3): a fourth card in the Pistes & Trails drawer paints winter ski-touring and off-piste routes with flag poles every few tiles and a violet dashed track. A route must start at a lift top, hut, piste end or trail; it is not a piste (no grooming, no difficulty). See `docs/backcountry.md`.
- **Avalanche danger 1-5** per route, from the avalanche model: it rises after storms and heavy fresh snow, and falls after control blasting and with time. The route inspector shows a danger rose and text such as "Considerable (3)", and the flag colours follow the level.
- Routes **close automatically at danger 4** ("Avalanche danger 4"); nobody is sent onto a closed route. You can override it per route or for all routes ("Open at danger 4+"), after a confirm ("Open at danger 4? Burials possible; patrol required."). The Advisor warns about open routes outside Ski Patrol cover and about routes kept open at danger 4+.
- Advanced skiers and boarders going off-piste prefer open routes at low danger. The Ski tourer guest type (below) uses `sim.backcountry` (`routes()`, `openRoutes()`, `dangerOf`, `isOpen`, `pickRoute`).
- **Snowboarder guest type**: the old cosmetic boarders (about 30 % of skiers) are now a real type, carved out of the existing solo / couple / budget / adventure arrivals so the volume does not change. They love the Stunt Park and wide pistes, rent boards more often, wear beanies and purple jackets, and sulk (a small happiness hit) after runs with long flat stretches or catwalks; they also pick lifts whose runs are steeper and wider. Saves from before this version keep their cosmetic boarders. The Snowboard Park Jam campaign now targets snowboarders (+140 %) and adventure seekers (+40 %).
- **Ski tourer guest type** (needs a backcountry route; winter and spring): rides a lift up, then skins up an open backcountry route to its summit; low spend, loves mountain huts, red shell and a backpack. Tourers never go out at avalanche danger 4 or higher, even when you keep the route open.
- **Powder Hounds campaign** ❄️ ($5,500, 10 days, winter): calls ski tourers and riders. Needs an open route below danger 4, a Ski Patrol Hub and a place to eat; works 30 % harder on a powder day and pauses while every route is closed for avalanche danger. Two new Advisor tips: Powder Hounds and the Snowboard Park Jam.
- Burials stay injuries: nobody is ever killed. A new repo test (`tests/repo/noDeaths.test.ts`) fails if any sim, UI, config or render string names a death.
- **Winter and backcountry guide**: two new pages (Sleighs, snowshoes & snowscooters; Backcountry & avalanche danger), updated Guests & seasons, Operations, Money, the glossary and the landing page, with seven new screenshots.
- **Balance** (docs/balance.md, "M6.5 STOP check"): the bot economy moves with the Snowboarder carve-out (golden 200 d +2.3 %; 360 d on 64 / seed 61 -5.0 %, 128 / seed 7 +1.1 %, 64 / seed 5 +1.3 %); the bot paints no route, so tourers never spawn there. Boarders are injured at 4.8 per 1000 guests, the same as the core types they come from. Goldens (`staff`, `yearReport`) re-recorded; the summer income bound is relaxed 0.97 -> 0.9.
- Developer: `npm run backcountry:sanity` (a real-page story: paint a route, a storm lifts the danger to 4, the route closes, tourers stop, the override asks for a confirm, blasting reopens it, save and reload identical), `scripts/analysis/botReplay.ts`; `npm run winter:sanity` now waits for a school class.

## [0.2.8] - 2026-10-30 (pre-release)

Hotels and calmer guests, the fourth content wave of Phase 6 (milestone M6.4). Changes since 0.2.7: a Small Hotel and a Luxury Hotel with a steaming pool, a Coffee Stand, Senior and School group guests, and the Wellness & Views and School Trips campaigns.

### Highlights

- Two hotels: a Small Hotel with 40 rooms over a lobby restaurant, and a Luxury Hotel with 30 suites for VIPs and couples and a heated outdoor pool that steams in the cold.
- A Coffee Stand: a tiny kiosk beside a piste or footpath where skiers pull over for a quick cup and a bite.
- Two calm new guests: Seniors who love terraces, views and pools, and orange-bibbed school classes that arrive by coach on weekdays.
- Two new campaigns: Wellness & Views for seniors and couples, and School Trips for quiet weekdays.
- The pool's heating shows up in your energy bill, so solar and wind now pay for a bit of luxury.
- Two new guide pages: Hotels & the coffee stand, and Seniors & school trips.

### Changes


- **Seniors** (new guest type): quiet guests who tire fast and need the toilet more often, take a coffee on the Heated Terrace or in the Café, walk up to a viewpoint now and then and never ski a black run. They arrive from level 2 once the village has a terrace, a café or toilets, most on weekdays, with grey hair and brown cardigans (`docs/guest-types.md`).
- **School groups** (new guest type): a class of 8-15 children and a teacher arrives by coach on weekdays in early December, January and summer, wearing matching orange bibs. The teacher walks them to the Ski School, Kids Ground, Playground or Petting Zoo (a Ski School teaches a big class in batches). Needs a kids venue; low spend, high volume (`docs/guest-types.md`).
- **Luxury suites** now fill without VIPs: about 4 in 10 couples (and a few well-off guests) book a suite when their wallet covers four nights, more in winter and at weekends; VIPs still check in first.
- **Coffee Stand**: a skier who skis within two tiles of an open stand, a little hungry or tired, sometimes stops for a quick cup and carries on.
- Checked: school classes cause no injuries (`scripts/analysis/incidentsByType.ts`).
- **Petting Zoo** is now a kids venue families can drop children at in summer.
- **Campaigns**: *Wellness & Views* ($8,000, 21 days; seniors and couples; needs a hotel pool or two viewpoints, a place to eat and toilets; premium day pass) and *School Trips* ($4,000, 14 days; weekdays only; needs a Ski School, a kids area and cheap beds; cheap day pass; 15 % stronger while Come by Train runs). Come by Train and Family Summer Camp now also reach seniors and school groups, and the campaign card shows the boost of the targeted guest types. New Advisor tips point to both (`docs/marketing-pricing.md`).
- **Small Hotel** (level 3) and **Luxury Hotel** (level 4): two roadside hotels that stay open all year. The Small Hotel has 40 rooms at the standard price ($40 a night) over a lobby restaurant; the Luxury Hotel has 30 suites at 2.5 times that ($100), draws VIPs first, and has a heated outdoor pool (20 guests at a time, a happier stay) that **steams when it is colder than 5 degrees**, glows at night and costs energy: the heating counts as energy demand, so solar, wind and hydro power pay for part of it. The VIP campaign now accepts a Luxury Hotel as its lodging, and the Advisor mentions VIP lodging once it unlocks.
- **Coffee Stand**: a tiny kiosk beside a piste, a footpath or a trail. A cup and a bite for $4 takes some of the edge off a snack-sized hunger (skiers coming down and hikers on a trail stop for one) but never replaces a real meal or the toilets.
- The VIP High-Rollers prerequisite now reads *Altiport, Luxury Hotel or 2+ chalets/apartments/hotels* (it already counted hotels).
- Balance: the bot economy moves with the two new guest types (money after 200 days on 64 / seed 61 +2.1 %; 360 days +8.7 %, 128 / seed 7 +1.4 %, 64 / seed 5 -3.2 %); the energy-bot test bound is relaxed from 0.97 to 0.95 after re-measuring three seeds (`docs/balance.md`, "M6.4 STOP check").
- Developer: `npm run winter:sanity` (a real-page winter story with both hotels, the pool steam, a coffee stand, seniors and school classes, save and reload) and `-- --start summer`; the `.gitignore` test no longer trips on a symlinked `node_modules`.

## [0.2.7] - 2026-10-30 (pre-release)

Summer content, the third content wave of Phase 6 (milestone M6.3). Changes since 0.2.6: a campground, a petting zoo, viewpoints and treehouses, quad tours, a climbing crag, rafting and canyoning on a river, angling with fish stock, two new guest types and two summer campaigns.

### Highlights

- A real summer: build a campground with a glowing campfire, a petting zoo, a viewpoint on the ridge and a treehouse in the forest, then run the new Family Summer Camp campaign.
- Adventure: quad convoys on your roads, a climbing crag on a real rock face, and rafting and canyoning on a river you dug yourself.
- Fishing: a Tackle & Bait Hut and fishing piers on lakes, ponds and rivers, with a fish stock that regrows, Catch & release or Keep, and ice fishing on frozen lakes in winter.
- Two new kinds of guests: mountain bikers on your trails and quiet anglers at the water.
- Angler's Paradise, a second new campaign, fills your lakes with anglers while the fish last.
- A new Summer page and a Quads, climbing, rafting & fishing page in the player guide.

### Changes

- **Campground** (summer lodging, level 1): 16 tent and caravan pitches around a campfire, $24 a night (budget tier), open in summer only. Budget and adventure guests pitch their tent first, the evening fire cheers campers up (more with toilets within 10 tiles), the fire glows and smokes at night. Footpath or hiking trail access; an Advisor tip for quiet summers (`docs/campground.md`).
- **Viewpoint** and **Treehouse** (hiker destinations): a timber platform with a railing and telescope for ridges and high ground (level 1), and a wooden house in the trees with a rope bridge that needs a forest around it (6 trees within 3 tiles, level 2, keeps the trees). Hikers climb to them for the view, they are Photo mode spots, and building a viewpoint on high ground pays a bonus goal (`docs/viewpoints.md`).
- **Petting zoo** (summer family attraction, level 1): a fenced pen with goats, sheep, rabbits and a donkey, $8 entry, closed in snow; stands on its own, no farm needed (`docs/petting-zoo.md`).
- **Mountain bikers** (new guest type, summer only): they arrive in about 10-20 % of the summer crowd once the resort has a rideable MTB trail and an open bike-capable lift, mostly ride the trails, rent bikes, wear a lime shirt and a helmet, and count as Adventure guests for campaigns (`docs/guest-types.md`).
- **Angling**: a Tackle & Bait Hut (rods, day tickets, bait) and Fishing Piers (four places each) on lakes, ponds, streams and dug rivers. Every water has its own fish stock that regrows; set the hut to Catch & release or Keep (earns a little more but thins the fish), and the Advisor warns when a water is overfished. In winter anglers ice-fish on frozen lakes and ponds. New **Angler** guests (quiet, low spend, steady) come only to a resort with a hut (`docs/anglers.md`).
- **Quad tours** (summer, level 2): a Quad Base beside a road or footpath sends a convoy of four quads (8 riders, $40 each) out and back along it from 10:00 to 16:00 every two hours, with dust trailing behind and a very quiet engine drone; closes in wind, snow and out of season. The engines scare wildlife and cost a little sustainability (never more than 3 points in total, `docs/quads.md`).
- **Climbing crag** (summer adventure attraction, level 2): a small hut at the foot of a natural rock face (it needs steep bare rock within three tiles and a footpath or trail), eight climbers at a time at $30 a climb, helmeted climbers on ropes on the real rock, an optional instructor (without one it runs at half capacity), and a rare twisted ankle that the Ski Patrol answers (`docs/climbing.md`).
- **Summer campaigns**: *Family Summer Camp* ($6,000, 14 days; needs a Campground plus a kids area or Petting Zoo, no Ski School) and *Angler's Paradise* ($3,500, 14 days; needs a Tackle & Bait Hut on water with fish, works in summer and autumn, half strength on winter ice). The anglers' campaign lifts anglers only and fades when the fish run low. New Advisor tips point to both (`docs/marketing-pricing.md`).
- **Water tours** (summer, level 3): a *Rafting Base* ($5,500, $30 a ride) within three tiles of a river or stream with brisk flow sends two four-person rafts downstream from 10:00 to 16:00, faster on fast water, with a splash at the rapids; rapids thrill the guests (more happiness, a higher price they find fair). A *Canyoning Base* ($4,800, $35) runs abseiling descents of a steep stream through rock. Both close in a storm, when the river freezes and when late-summer water runs low, a rare twisted ankle brings out the patrol, and rafting costs nothing in sustainability. A river you dig from a spring or lake works as well as a natural one (`docs/water-tours.md`).
### Fixes

- **Treehouse on a slope**: it no longer stands on a tall grey retaining skirt; the building is seated mid-slope and its trunks reach down to the lowest corner (`docs/viewpoints.md`).
- **Mountain bikers and anglers read in a crowd**: about 85 % of bikers wear lime (with a helmet) and 80 % of anglers teal (with a cap), instead of about half.
- **Dust, snow puffs and confetti** are soft round sprites, no longer flat squares.
- **Dug rivers on slopes**: the channel bed now descends continuously (both corners of every tile edge are cut to one level that never rises along the flow), so a river no longer shows a saw-tooth of tilted water sheets, single-corner pits, or a surface that seems to climb the hillside; the water surface of a bend can never rise above its entry level. Flow animation direction is pinned downstream by a test (`docs/rivers.md`, "Bed and flow direction").

- **Website and guide**: two new guide pages, *Summer* and *Quads, climbing, rafting & fishing*, new screenshots (campground at night, petting zoo, treehouse, quad convoy, climbing crag, rafting, anglers, ice fishing, the Marketing drawer with the summer campaigns), guide updates for guests, money, operations, career, building and the glossary, and a *summer attractions* fact on the landing page.
- **Developer**: the `Bot` has a `summer` option (default off, so the goldens stay put): hiking and MTB trails along every lift line, then a campground, a petting zoo and a viewpoint at the end of the wish list; `scripts/analysis/summerBot.ts` prints the summer revenue share with and without it (`docs/balance.md`, "M6.3 STOP check"). The staff golden `progression` part moved because of the rafting and canyoning unlock rows (nothing else). `npm run summer:sanity` plays the summer story in the real page (a river from a natural spring, a pond, campground, petting zoo, tackle hut + pier, rafting base on the river and a quad base, a summer fortnight with every attraction serving guests, a quad convoy and a raft ride seen, anglers arriving, save, reload, every saved part identical, MaterialGuard 0, 0 console errors); the flicker harness has a `64-summer-content` scene (`docs/flicker.md`). `docs/playtest-m63.md` is the human checklist for the summer content.

## [0.2.6] - 2026-10-29 (pre-release)

Rivers and mid-stations, the second content wave of Phase 6 (milestones M6.2 and M6.6). Changes since 0.2.5: dig a river from a spring, a suspension footbridge, mid-stations on gondolas, cable cars and detachable chairs, the six-seat high-speed chair, quieter closure toasts, drawers that step aside on every touch screen.

### Highlights

- Dig a river: find the cyan spring rings, drag to a lake, a stream or the map edge and the route is found for you; it runs calm, brisk or as rapids with white water, and freezes over in a hard winter.
- Suspension footbridge: a rope-and-plank bridge spans a river, lake or gorge up to 12 tiles for footpaths and hiking trails; hikers stop mid-span for the view.
- Mid-stations: add a station half way up a gondola, cable car or detachable chair so guests (and hikers) can get on and off in the middle.
- A new high-speed six-seat chair with a wind visor, at resort level 3.
- Several closures for the same season (no snow, too warm) now show one toast instead of a stack.
- On phones and tablets the open drawer steps aside when you paint, so pistes and ponds can be drawn.

### Changes

- **Dig a river** (Landscape > Water, resort level 2): drag from a spring, a lake shore or a stream bank to a lake, a stream or the map edge and the route is found for you along the fall line; the ghost shows the channel, how deep it cuts (blue to orange), the length, the drop and the cost, and says plainly why a route is refused. *Place spring* ($250, also a card in the Terrain drawer) makes a source anywhere the ground rises on two sides, *Fill in river* puts the ground back, one undo step per river, and cyan rings mark the natural springs while the Water tab is open (toggle *Springs*). Keys 7 / 8 / 9; on touch a second tap confirms. See `docs/rivers.md`.

- **Rivers, groundwork** (no tool yet): the data model and planner for digging a river from a spring, lake shore or stream down to a lake, a stream or the map edge (1 tile wide, cut at most 6 steps deep per tile, cost and plain-language refusals), saves, undo, and 1-3 natural spring sites per map derived from the seed without changing the terrain. Nothing changes in existing games until a river is dug (`docs/rivers.md`).

- **River flow, groundwork**: every stream and dug river now has a discharge (springs, lake outlets, branches and merging tributaries add up), a seasonal factor (snowmelt in spring, low water in late summer) and a calm / brisk / rapids class from its drop per tile. A river adds a little wildlife-habitat sustainability. Nothing changes in games without a dug river (`docs/rivers.md`).

- **Rivers look alive, groundwork**: dug rivers are drawn by the water mesh with their own flow speed per tile, whitewater on rapids and a few capped splashes (no extra draw call), and a dug river freezes after three days below -2 C (flow stops, water tours close) and thaws after two days above +1 C. Natural streams, ponds and lakes keep their winter look (`docs/rivers.md`).

- **N-station lifts, groundwork** (no tool yet): a gondola, cable car or detachable chair can now have one or two mid-stations in the model (the tool follows, see below). Every segment is checked on its own, the mid-station gets a flat pad and towers keep 2 tiles away, guests can ride between any two stations and get off nearest their goal, no carrier ever exceeds its capacity, and saves gain an optional station list (format 3; every existing lift stays a plain two-station lift). Nothing changes in existing games (`docs/mid-stations.md`).

- **Mid-stations on a placed lift**: select a gondola, cable car or detachable chair and press *Add mid-station* in the lift inspector, then aim along the line: the ghost snaps to the nearest valid spot (up to 4 tiles away), shows the price (the extra station, cable and towers) and says plainly which segment is refused and why. Click builds it, *Remove mid-station* takes it out again (half the extra cost back), both are one undo step, and the lift must be empty first. Guests ride and get off there and take a run from the mid-station; hikers and bikers use the trails from it. The mid-station is a pass-through hall (platforms, canopy, glazing for gondolas, stone for the cable car, lamp posts) and the carriers crawl through it. In walk mode you can board at a mid-station and press E to get off there. A day pass is still sold once per guest and day, however many segments they ride (`docs/mid-stations.md`).
- **Suspension footbridge** (resort level 3): drag a footpath or hiking trail across a river, a lake, a pond or a deep gorge that a regular bridge cannot span (5 to 12 tiles) and the drag turns into a rope-and-plank suspension bridge by itself (steel cables for footpaths, rope for hiking trails): towers, sagging cables, a plank deck that dips a little mid-span, hand ropes, snow on the deck in winter. The ghost shows span, deck level and price ($400 a tile plus $800 for the anchors, no upkeep); refusals say why (*Span too long: max 12 tiles*, *the banks are too uneven*). Walkers cross it on the deck, hikers use the trail version as a viewpoint: they stop mid-span for the view. Bridges over dug rivers work like those over streams (all four path kinds; a river cannot be filled in while a bridge crosses it).
- **High-speed six-seat chair** (resort level 3): a detachable six-seater with a wind visor and its own teal station. It out-carries a quad but loads at a slower cadence than the plain six-pack, and it may have mid-stations.

- **Quiet seasonal closures**: when several attractions close for the same seasonal reason within a few seconds (no snow, too warm, out of season) the game shows ONE toast (*3 winter attractions closed for summer: Magic Carpet, Ice Rink, Heated Terrace*, with a *Go to* for the first) instead of a stack; each attraction toasts once per season, and the News keeps one row per reason and day. Breakdowns, storms, avalanches and other surprises still get their own toast.
- **Pricing sliders**: the − and + buttons now sit on the same row as the slider (− slider +, vertically centred, 28 px; 44 px on touch) instead of above and below it, and the Pricing rows fold into two tidy lines on phones.
- **Build cards**: long names such as *Lodge/Restaurant* wrap at the slash instead of in the middle of a word.
- **Drawer tabs never clip**: the Buildings and Landscape tab strips (and the Operations tabs) scroll sideways with small ◀ ▶ arrows that appear only when more tabs are hidden, keep the chosen tab in view, and fade a half-visible card at the rail edge so no stray price fragment ("$2") peeks out.
- **Website screenshots**: toasts are hidden in all screenshots; the bridges shot shows the four bridge kinds over a real one-tile stream without any stand-in markers; the update-card and crossings shots are closer.
- **Touch: the open drawer tucks away on every touch screen** (it used to be short landscape screens only): on a phone held upright or a tablet the tall *Pistes & Trails* and *Landscape* drawers covered the middle of the map, so a piste or a pond could not be painted. Choosing a card or touching the map now tucks the drawer away; the ☰ options button (always shown on touch) or a tap on the dock brings it back. The *Support the game* link in the menu footer and the *Advanced* row of New game are now 44 px tall on touch.
- **Walk mode crosses bridges again**: a bridge deck whose ramp rose more than 40 degrees (a suspension bridge over a gorge whose banks fall away at the edge) was a wall for the walker, who also slid back down it; deck ramps are now stairs. Found by the Phase 6 sanity walk.
- **Developer**: `npm run phase6:sanity` plays the whole Phase 6 story in the real page (a river dug from a natural spring, footpath / hiking trail / suspension bridges over it, a gondola with a mid-station ridden in ride-along, save, reload, identical state, MaterialGuard 0). The flicker scripts now build the demo resort they always meant to (`populateDemo('medium')`, the capitalised name silently built nothing), with new `64-summer-river` and `64-winter-mid` scenarios. `docs/playtest-m62.md` is the human checklist for rivers and mid-stations.

## [0.2.5] - 2026-10-29 (pre-release)

Version 0.2.4 was skipped (it was never released); 0.2.5 follows 0.2.3 directly. Changes since 0.2.3: an easier first year, tidier towns, bridges built as part of drawing, the Eco programme, an update card with What's new, and Sponsor links. Still a pre-release; not 1.0.

### Highlights

- Easier money: you start with $150,000, the quiet months cost less, and Ranger Rudi has cash tips when you run thin.
- Bridges are part of drawing: drag a path, road or trail across a pond, gap or stream and the bridge is built for you, with a clear Crossings choice over the rail.
- The new Eco Centre opens an Eco programme: five policies and a carbon-neutral certificate for a greener resort.
- Generated towns have tidy footpaths, and Rudi's advice now shows in full.
- A small card tells you when a new version is ready and what is new in it.

### Changes

- **Website footer**: tidy four-column footer (heading above a vertical link list, aligned columns, 2 columns on phones, underline only on hover).
- **Update card + What's new**: when a new version is waiting, a small non-blocking card (no dialog, nothing is paused) says *A new version is available: 0.2.5* with a few plain-language highlights of what changed (read from the new build's `whats-new.json`; offline it just says *A new version is ready*), with *Reload now* (autosaves first) and *Later* (no reminder for an hour). The first launch of a new version shows a one-time *What's new* card, and the About dialog has a *What's new* button. Highlights come from a `### Highlights` block in each CHANGELOG release (`npm run whats-new`). `docs/pwa.md`.
- **Sponsor link**: a discreet *Sponsor on GitHub* heart link in the website header and footer, the About page (with a short support note) and the landing page, plus *Support the game ♥* in the game's About dialog and menu footer. Plain links to <https://github.com/sponsors/maartenba> that open only on click; the game stays free, no ads, nothing nags.

- **Easier money (Career)**: starting cash $130,000 -> $150,000 (Relaxed $225,000, Challenging $112,500), the first four goals pay $2,000 more in total, the quiet months cost less (idle lifts draw 25 % energy, closed winter venues 15 % upkeep, furloughed staff 35 % wages) and autumn brings more day guests (0.4 -> 0.5). Ranger Rudi's *In debt* advice now lists concrete options and a new *Cash tips* card appears when cash is thin in the first two years. See docs/money-tips.md, docs/balance.md "Money pass".

- **Bridges are part of drawing a path**: the separate Bridge tool, bridge-type select and *Build bridge* button are gone. Drag a footpath, road, hiking trail or MTB trail across a pond or gap and the matching bridge (footbridge, road bridge, wooden hiking bridge, MTB bridge) is built as part of the stroke; the ghost shows the raised deck, span and price, or why not (*Span too long: max 3 tiles*, *Keep dragging to the far bank...*). Rail still cannot cross water. `docs/bridges.md`.
- **Trails bridge ponds, lakes and gaps again, and the rail toggle is now *Crossings***: a wobbly freehand drag across a pond used to be refused with *Bridges must run in a straight line*; the bridge now runs straight on from the bank and the trail carries on where you ended the drag (hiking trail: wooden hiking bridge, MTB trail: MTB bridge, summer and winter alike, gaps included). MTB riders can now actually ride over a trail bridge or stream crossing (they could not before). The drawer section is called **Crossings** in both Paths & Roads and Pistes & Trails (over rail: your choice of level crossing or bridge; over water and gaps: a bridge, automatic; other paths and roads: merge), ski pistes stop with a clear reason at water and rail, *Start the trail next to a path, building or another trail* replaces the clipped *Trails must connect...* tip, and the ghost tooltip always fits on screen. `docs/bridges.md`, `docs/crossings.md`.
- **Stream crossings are real bridges now** (owner report *Tried bridge here, alas*): a trail, footpath or road over a one-tile stream used to be a faint translucent patch on the water with no deck and no price. It now builds the matching bridge (footbridge, wooden hiking bridge, MTB bridge, road bridge) at the span-1 bridge price, with deck, rails and supports, snow on the deck in winter, a *... over stream: span 1 tile, $120* tip in the ghost, undo, refund and save like any bridge. Old saves keep their crossings: they load as free bridges. Hikers and bikers walk over them. `docs/bridges.md`.
- **Cross rails: level crossing or bridge for every walkable kind**: a clear two-line toggle in the Paths & Roads and Pistes & Trails drawers (level crossing by default). Footpaths and hiking trails can take the footbridge ($900), MTB trails a new **MTB ramp bridge** ($1,100); trails over rail now get a real crossing too (they used to cross with nothing). Roads always use the level crossing (no road overpass yet). `docs/crossings.md`.
- **Tidier tool tooltips**: the ghost tooltip stays inside the screen and wraps; *Blocked: Roads must start at the road entrance* now says where to start (*Start the road from the road entry (the grey stub at the map edge) or extend an existing road*).
- **Cleaner footpaths in generated towns**: leftover strokes from rejected building sites, ladders and double-width bands are gone; towns now get a tidy street network (short single-tile spurs to doors, no parallel runs, no pinholes). The player's path tool is unchanged.
- **Ranger Rudi's advice shows full messages**: advice text is no longer cut with an ellipsis; the card grows to a maximum height and the list scrolls, and Show me / Dismiss sit beside or under the title. Goal names in the Goals card wrap instead of being clipped.
- **Eco Centre and Eco programme**: a level-4 building (green roof, solar canopy, small turbine) that opens an *Eco programme*: five funded policies (electric groomers, a car-free village, habitat corridors, local produce, smart snowmaking) with a start fee, a daily running cost and a trade-off each, plus a carbon-neutral certificate (three policies and renewable power) that brings a lasting arrivals boost. Together they can lift the Sustainability score by up to 29 points; they cost about $77 a day and are roughly profit-neutral, so it is a strategic choice. Ranger Rudi suggests it when Sustainability is your weakest area; the year report lists the programme (`docs/eco.md`).
- **Developer: `createSim` defaults equal the real game** (events, stories, remote supply and campaigns v2 are on by default; callers only opt out). `docs/balance.md`.

## [0.2.3] - 2026-10-28 (pre-release)

Changes since 0.2.2: toilets and a comfort need, level crossings, footbridges and bridges, trail access, four new marketing campaigns, plus the inert frameworks (tours, viewpoints, lodging tiers, guest types) that the next content builds on. Still a pre-release; not 1.0. Guide, landing page, screenshots (toilets, level crossing, footbridge, bridges, the new campaign cards) and developer docs were updated; the staff / year-report goldens were re-recorded (`docs/balance.md`, "M6.1 re-record").

### Highlights

- Toilets: guests get an urge, and an unmet one costs a little mood. Build a few.
- Trains and cars can cross safely: level crossings, footbridges over the rail and real bridges over water.
- Four new marketing campaigns, including Come by Train and the Snowboard Park Jam.
- Hiking and MTB trails can now serve buildings such as the Mountain Hut and Ranger Station.
- Ranger Rudi explains himself better, with full advice text and clearer "why can't I build here" messages.

### Changes

- **Rail level crossings**: footpaths and roads can now cross a straight rail line at a right angle (drag across the rail with the Footpath or Road tool; the tooltip shows the crossing and its cost: $150 / $400). The barriers come down, a quiet bell rings and red lamps blink a few seconds before a train arrives; guests and cars always wait, trains never stop, and nobody is ever on the crossing when a train passes. Rail laid across a footpath or road makes a crossing too; bulldozing a crossing turns the tile back into plain rail. `docs/crossings.md`.
- **Bridges**: a Bridge tool in the Paths drawer builds a footbridge (footpath), a wooden hiking bridge, an MTB bridge or a one-lane road bridge from one bank across a stream, pond or gap to the other (spans up to 4, road 3; the preview shows span, deck height, supports and price, or why not: too long, solid ground needed at both ends, too low over the water, something in the way). Guests and cars walk and drive on the raised deck, a bridge is removed whole with the Bulldozer and undoes in one step; old stream crossings keep working. Rail still cannot cross water. `docs/bridges.md`.
- **Footbridge over the rail**: the Paths drawer has a *Bridge over rail* toggle; a footpath drawn across a rail line then becomes a timber footbridge with stairs ($900) instead of a level crossing: guests climb over the track and never wait for a train. Ranger Rudi suggests it when guests lose a lot of time at a crossing.
- **Comfort need + Toilets**: guests now get an urge that grows while they are out (walking faster than standing) and drops at a toilet or, partly, when they eat. Above 0.55 they walk to the nearest open Toilets; an unmet urge costs a little mood (never more than 0.18 of the happiness target) and some leavers write one plain review line about it. New 1x1 **Toilets** building (Services tab, $600, upkeep $3/day, free to use, 4 cubicles, one-tick service; footpath, hiking trail or beside a piste). A block that serves more than 70 guests in a day is overrun (half relief, no goodwill; the inspector shows "Used today"). Rudi's new `toilets.none` rule asks for toilets when there are none or 25 % of the guests are desperate. The pre-built starter resort (sandbox, demo towns, balance bot) gets one free toilet. `createSim({ comfortNeed })` defaults ON; saves from before simply load comfortable. Details: `docs/comfort.md`.
- **Facilities rating facet**: a ninth rating bar, 6 % of the score (comfort satisfaction, toilet cover of open pistes and the village, toilets per guest); the other weights were scaled by 0.94 (happiness .22, safety .17, variety .13, piste quality .10, queues .10, crowding .04, value .10, sustainability .08). Before / after star distributions are in `docs/rating.md`. The balance bot builds one more toilet per ~100 guests.

- **Tour attraction system** (no new building yet): a generic guided ride / hike along a route that the planner finds from a base building over the attached path, road, trail or piste tiles. Guests queue at the base, board scheduled departures (seats, ticket, staff, seasons), ride off the nav graph for the trip and return happier. Wind, avalanche danger on the route, the season, a broken route and frozen water close a tour (rides in progress always finish, nobody is hurt). Motorised tours stay off pistes, scare wildlife and take a capped 3 points off the sustainability facet. The inspector shows departures today, riders, revenue and the next departure; cosmetic carriers are instanced and capped. The sleigh, snowshoe, snowscooter, quad, canyoning and rafting content builds on it. `docs/tours.md`.
- **Viewpoint system** (no new building yet): scenic spots score their view (how much lower ground they see, and how high they are), hikers pick them as goals and stay longer for a small mood boost, and Photo mode gets a **Viewpoint** button that frames the view from there. A new *needs forest around it* placement rule (used by the treehouse) keeps the trees standing. `docs/viewpoints.md`.
- **Clearer "needs a road or footpath" ghost message**: the placement ghost now says *why* a path that looks close does not count: it touches only a corner ("move it one tile"), it is one tile away, or the footpath is not linked to the road entrance ("Needs a connected footpath"). The ghost verdict always equals the placed building's real status (property test `tests/build/placementPreviewAgrees.test.ts`). `docs/placement-rules.md`.
- **Trail access**: buildings can now be served by a hiking / MTB trail that is connected to the village (new `trail` access kind). The Mountain Hut, Ranger Station, Adventure Park and Alpine Farm accept a trail next to them (Café and Stunt Park keep accepting a piste edge). A building reached only on foot (trail or piste edge, no footpath or road) pays +25% upkeep ("Supplied on foot" in the inspector). `docs/trails-access.md`.
- **Lodging v2 framework** (no player-visible change yet): lodging specs can carry a price tier (budget x0.6 / standard x1 / luxury x2.5), a season window ("Closed for the season", no check-ins) and a pool amenity (extra places and a happiness bonus for overnight guests). Chalet, Apartment and Base Lodge are unchanged. The campground and hotels build on it. `docs/lodging.md`.
- **Walk mode on bridges**: the first-person walker now follows bridge decks and the rail footbridge stairs (it used to stay at ground level). Ride-along does not climb bridge ramps yet.
- **Four new marketing campaigns**: *Come by Train* (needs a served Train Station; moves road arrivals onto the rail up to the station's 150-guest capacity, which empties the car park, and a small capped sustainability bonus for the share of guests arriving by train), *Snowboard Park Jam* (Stunt Park, open lift, Rental), *Hike & Bike Weekends* (summer / autumn, works mostly on weekends and holidays) and *Festival Season* (works around a booked festival). Unmet requirements get a Show me button, the running Come by Train card shows the rail share and station load, and Ranger Rudi suggests it when the station sits idle or the car park is full. See `docs/marketing-pricing.md`.
- **Guest-type framework** (no player-visible change yet): guest types are now extensible data (`src/config/guestTypes.ts`: season shares, minimum level, required buildings, weather response, appeal profile, marketing segment, look hooks). The arrival mix draws extra types from a separate stream behind the `guestTypesV2` flag (off), the Statistics dialog gains a "Guests by type" card, and the guest inspector shows type labels. No new type is active yet; Snowboarder, Mountain biker, Senior, Ski tourer, School group and Angler build on it. `docs/guest-types.md`.

## [0.2.2] - 2026-10-27 (pre-release)

Changes since 0.2.1: a real calendar, runs, energy, maintenance, snowmaking control and a lot of polish. Still a pre-release; not 1.0. The website, player guide and developer docs were brought up to date (new guide sections *Calendar & seasons*, *Runs*, *Planned maintenance*, *Snowmaking*, *Energy and sustainability*, a loading-screen entry in Troubleshooting, new screenshots `ui-runs-tab`, `runs-overlay`, `ui-maintenance`, `ui-snowmaking`, `ui-energy-tab`, `energy-solar-wind`, `ui-loading`, and a re-shoot of every picture with the date chip).

### Highlights

- The game now has a real calendar: winter is December to March, and festivals sit in their proper months.
- Pistes are split into named runs that you can open, groom and rename one by one.
- Green energy: solar, wind, hydro and biomass take a bite out of the lift power bill.
- Lifts get a yearly service, and snow cannons get an on/off switch (or Auto).
- Hungry hikers are fed better, and the loading screen now shows what it is doing.

### Changes

- **Energy grid + green buildings**: a new Energy tab in the Buildings drawer with a Solar Array, a Solar Plant (level 3), a Wind Turbine (level 2; exposed ground only, shuts down in storms, spinning rotor), Small Hydro (on a stream bank), Biomass Heating, a Tree Nursery and a Recycling & Compost Centre. Generators take a capped share (at most 60 % of the day's demand) off the lift energy bill, surplus is not sold, so energy is never free; typical payback 2.5-4 game years (biomass is the slow one). The sustainability facet now counts net grid purchase per guest (+4 points for recycling, nursery saplings count against the forest you cleared); Ranger Rudi suggests a Solar Array when energy is your weakest green spot; inspectors show output now, today / yesterday and the share of the bill each unit offsets. Games without generators are unchanged. `docs/energy.md`.
- **Pistes are runs**: painted strokes that touch no longer count as ONE piste. The network is split at junctions and lift stations into runs, each with its own name, difficulty (from its own tiles), length, drop and slope; wide pistes stay one run. New *Runs* map overlay with a label per run. See `docs/runs.md`.
- **Planned lift maintenance**: every lift now has an annual service. By default (Operations > Maintenance: Auto) winter lifts are serviced in April and summer-only lifts in October, or in a month you pick per lift; a service closes the lift for 2-3 days (basic) or 5-7 days (thorough, when its inspection level is thorough) but only once it is empty, is announced in the news the day before, bills 'maintenance' (cheaper with a Lift Workshop, shorter and cheaper with crew morale and the Lift mechanics course), restores condition, partly resets age and lowers the breakdown risk until the next one. Skipping it (Manual policy or a missed window) makes the lift 'service overdue' and raises its breakdown risk, escalating (x2.1 after 90 days); Ranger Rudi warns before winter. Inspector: last / next service, window, Service now, cost and risk text. Old saves load as Auto with the service clock starting at load. See `docs/lift-ops-and-debt.md`.
- **Hungry hikers**: measured first (`npm run analysis:hunger`): ordinary resorts were already mostly fine, but stressed guests left starving 6-8 % of the time and only 0-10 % of trips had a food stop. Now hikers eat before a trip when hungry (above 0.45), walk slightly more slowly into hunger, count huts / cafes / terraces / the farm shop within 8 tiles of any point of the route as food stops (lunch on the way, not only at the goal), 40 % bring a free packed lunch, and the trip planner shortens or refuses a trip that would end starving. New Ranger Rudi tip 'Hikers are going hungry' (add a hut or cafe near the trails). Results and tables in `docs/hiking.md`.
- **Almabtrieb is now easy to see**: it only runs with an Alpine Farm, and used to start silently. Now it is announced 3 days ahead (news + Ranger Rudi 'Almabtrieb in N days', 'Show me' goes to the base station), starts with a news item on 1 October, is listed in the Events panel with its date, gives a small x1.06 arrival bonus and dresses the road by the base station for its 11 days. Without a farm Rudi suggests building one. Debug: `__slope.events.start('almabtrieb')`. See `docs/festivals.md`.
- **Snowmaking switch**: every snow cannon can be turned off in its inspector, and Operations has a Snowmaking row with a global mode (On = as before, Off, Auto = pause while the snowline is above your pistes or the daily high is above +4 °C, resume when it cools) plus Turn all cannons off / on. Switched-off cannons are mothballed: no energy, no water, 15 % upkeep. Clear status lines ("Paused: snowline above this piste (1,420 m)", "Off by you", "Auto: waiting for cold") and two Ranger Rudi tips. Existing games and saves behave exactly as before (default On). See `docs/ops.md`.
- **Real calendar**: months and seasons now follow the northern hemisphere: winter Dec-Mar, spring Apr-May, summer Jun-Sep, autumn Oct-Nov (new games start 1 December). A persistent date chip in the HUD ("Sat 14 Feb · Winter · Year 1", tooltip with day of year and time), real dates in the speed panel, news, month cards, year report and save list, and the Events calendar gains today's date, countdowns, start windows and a January-December strip. Festivals moved to their real months (Christmas Market Dec, Carnival Feb, World Cup Jan-Feb, Music Festival Jun-Aug, Almabtrieb early Oct, New Year on 31 Dec). Saves are unaffected by the labels.
- **Climate follows the calendar**: the longest day is now 21 June and the shortest 21 December (was 1 Aug / 1 Feb), the coldest point of the year mid-January and the warmest mid-July, late March is spring skiing (slush in the afternoons, low pistes melt out in early April, snow stays high until June), the first snow falls on the peaks in October and reaches the valley in late November. New games start with shorter December days (lifts open 08:29). Also fixed: a game saved mid-day no longer loses that day's unbilled snowmaking energy, and animals no longer flee from stale guest positions right after a load. Re-baselined tests and balance; tables in `docs/time-flow.md` §10 and `docs/balance.md`. The speed panel's date line has a tooltip (full date and day of year) and the night-warp badge on the moon button is clearer.
- **Train Station can stand on the end of a rail line** (the rail stays under the platform; ghost tip: "Place the station on the end of a rail line, with a footpath next to it"). **Shops, chalets and apartments** now accept a footpath as well as a road; café and stunt park also accept a piste edge. **Speed panel** no longer wraps at night: the fast-night marker is a small badge on the moon button.
- **Loading indicator on the splash**: a slim progress bar with stage text ("Loading the mountain…", "Carving the terrain…", "Planting trees…", "Warming up the lifts…") driven by real boot stages (`src/ui/bootProgress.ts`, pure DOM, inline CSS in `index.html`, no layout shift, works offline). Indeterminate fallback, a slow-load hint after 8 s, an error state with a Reload button if boot throws, reduced-motion respected, `role=progressbar` + polite live text, smooth fade-out. New Game / Continue reuse it (they reload into the same boot). Dev: `?bootdelay=ms`, `?bootfail=1`, `npm run boot:shots`.

## [0.2.1] - 2026-10-27 (pre-release)

Changes since 0.2.0. Still a pre-release; not 1.0.

### Highlights

- All-new music: nine procedural tracks, a Music style picker and a Next track button.
- Calmer ambience, a bit quieter by default.
- Lift towers are shorter and sturdier, with more of them where the ground is steep.

### Audio: rewritten music and calmer ambience
- **Nine procedural tracks** (Morning Snow, Alpine Noon, Après, Starlight, Summer Meadow, Autumn Gold, Blizzard, Title Theme, Festival) with harmonic instruments (pad, harp, guitar, electric piano, flute, strings; the bell sounds are gone), scale-correct voice leading and a pentatonic lead. Tracks are chosen to fit season, time of day, weather and busyness, never repeat back to back, and crossfade.
- **Settings**: a *Music style* selector (Auto, each track, Off) and a *Next track* button with a "Now playing" line (the music keeps playing for 25 s while the paused Settings dialog is open so you can preview it).
- **Calmer ambience**: noise beds only (no whistling oscillator tones), slow drifting modulation, quieter birds and crickets, and a lower default ambience volume (**0.28**, was 0.45).
- Verified offline: a software Web Audio renderer measures every track and layer (peak, DC, clicks, loudness, spectrum) and is cross-checked against Chrome's `OfflineAudioContext` (`npm run audio:render`, `npm run audio:crosscheck`). See `docs/audio.md`.

### Lifts: towers are no longer crazy tall
- Hard tower-height caps (head above its foot, 1 unit = 10 m): T-bar 35 m, chairs 50 m, gondolas 60 m, cable car 100 m (were 40 / 60 / 70 / 120), and a tower may not be taller than its longer adjacent span. The solver now prefers **more, shorter towers** (denser spacing, soft heights 22 / 30 / 38 / 70 m) over a few tall ones. Refusals read "Towers would need to be N m tall ...: shorten the span, clear the forest lane or pick another route". Tall towers get thicker poles and masts. Existing lifts are untouched. See `docs/lifts-clearance.md`.

### Game: anonymous, opt-in analytics
- **Google Analytics in the game** (`G-NX37ERE0S9`, `src/analytics/`), consent first: nothing is loaded or sent until `localStorage['slope.consent.analytics'] === 'granted'` (same key as the website). A small non-blocking card on the title screen ("Allow anonymous stats" / "No thanks") and **Settings > Privacy** (toggle, off until granted, link to the privacy page). About dialog updated.
- Whitelisted, typed events only (no free text, names, seeds, saves, coordinates): `app_start`, `game_start` / `game_load`, `level_up`, `goal_done`, `scenario_result`, `year_end`, `achievement`, `festival_booked`, `staff_upgrade`, `view_mode_used`, `feature_first_use`, `error` (class only), `engaged` (every 5 visible minutes). Rate limited, capped per session. One observer-only bus subscriber: `stateHash` unchanged (tested).
- **Never hampers offline play**: the script is injected lazily and never awaited; offline = nothing injected and events dropped (no queue, no retries storm); the service worker never touches Google hosts. Never active in dev, on localhost, in headless browsers, or with `?analytics=0`. New `npm run analytics:e2e` (offline / blocked / consent matrix with intercepted Google hosts). See `docs/analytics.md`.

### Website: analytics, SEO, story
- **Consent-first analytics** on the website and guide (Google Analytics `G-NX37ERE0S9`, Consent Mode v2): a small accessible consent bar ("Allow anonymous statistics?"), footer link *Privacy & analytics settings*, shared `localStorage['slope.consent.analytics']` with the game, nothing loaded until "Allow", never on localhost / headless, works without JavaScript. New **/privacy/** page. The "no tracking" claims everywhere now read: no ads, no accounts, saves stay on your device, anonymous opt-in statistics.
- **SEO**: unique titles (< 60) and descriptions (120-155), canonical URLs, Open Graph + Twitter cards with a 1200x630 card per major page (`npm run site:og`), JSON-LD (VideoGame / WebApplication, WebSite, BreadcrumbList, AboutPage), favicon set + `site.webmanifest`, breadcrumbs, related-page links, footer sitemap, `sitemap.xml` (with `/play/` and lastmod) and `robots.txt`, a real 404 page, SEO tags on the game's own `index.html`. `site:check` lints all of it.
- **About**: "Why I built this" section on the landing page and a full **/about/** page.

## [0.2.0] - 2026-10-26 (pre-release)

Second pre-release (still not a 1.0). Adds Phase 5 (goals, ride-along, photo & walk modes, progression, scenarios, achievements, staff, festivals, stories, rivals, build depth), touch support, colour-blind palette, Statistics, named regions, the Landscape drawer and redesigned Terrain / View drawers.

### Highlights

- Goals, a ranger advisor, ride-along, photo and walk views, resort levels, six scenarios and a Resort of the Year report.
- Staff, festivals, story guests, rival resorts and a sustainability rating deepen the resort game.
- Touch support, a colour-blind palette, Statistics and a Landscape drawer.

### Release prep (0.2.0)
- Version bumped to **0.2.0** (package, lockfile, About label, service-worker cache version, README, docs, site). Still a pre-release; not 1.0.
- **Website and guide updated**: new guide page *Touch & tablets*, a Statistics section in *Money*, the redesigned Terrain drawer in *Building* (and the Landscape intro: trees only there; build in any season), the View drawer in *The interface*, region names in *Getting started*, the colour-blind palette and Touch setting in *Settings*, a text-field note in *Shortcuts*; landing page gets touch, colour-blind and statistics cards, facts and an updated FAQ. 7 new screenshots (`ui-terrain-drawer`, `ui-view-drawer`, `ui-stats`, `touch-phone-hud`, `touch-phone-place`, `touch-tablet`, `cbsafe-pistes`) and a re-shoot of every picture. Harness: `local` option (localStorage before boot).
- Docs: `progression.md`, `depth.md`, `ui-kit.md`, `visual-qa.md`, `release.md`, README and AGENTS.md brought up to date.

### Drawers
- **Terrain and View drawers redesigned** like Buildings / Pistes / Landscape: card rail with procedural SVG icons, key badges, cost hints, hover info cards, selected states, grouped sections (Sculpt; Camera / Modes / Overlays / Season) and a side control column (target, brush, slope, live ghost cost + tiles). The View drawer gains rotate, zoom and ride-along cards. All hotkeys unchanged.

### Touch and accessibility
- **Touch support** for tablets and phones (`docs/touch.md`): one-finger pan, pinch zoom, two-finger twist rotate, tap to select or aim, a two-step building placement (ghost first, then tap again or press Place), long press to cancel, a pan / paint toggle for drag tools, a two-finger tap for undo, on-screen controls (and a joystick) for walk, ride-along and photo mode, 44 px targets, a compact layout for narrow and short screens, safe-area insets and no page zoom / scroll / pull-to-refresh. Settings > Accessibility > Touch controls: Auto / On / Off (Auto follows `(pointer: coarse)`). Desktop behaviour is unchanged.
- **Touch verified end to end** (`npm run touch:e2e`, `docs/touch.md`): real emulated touch on phone, phone landscape and tablet (585 checks) found and fixed: a walk joystick that never worked (`touch-action`), a Pause button that hopped, lost taps on a busy frame, a vanishing Select hover info, a twist that lost its first degrees, one-tap lift stations (now two-step), no photo pan, hotkeys firing while typing in a text field, a Pistes drawer without a usable card rail, drawers covering the whole landscape map (tuck away + options button), and many targets under 44 px. Holding a finger on a button shows its tooltip.
- **Colour-blind-safe palette** (Settings > Accessibility > Colour palette): Okabe-Ito based piste difficulty, overlay and status colours; reduced motion now also stills the animations inside the UI panels.

### Statistics
- **Statistics dialog** (`I`, top bar chart button, pause menu; `docs/stats.md`): charts of guests, cash, rating with the sustainability facet and revenue by category over 30 days, a year, two years or all time (older days are kept as monthly summaries). Colour-blind-safe palette, keyboard / hover readout and a numbers table. The history is observer-only and adds well under 50 KB to a save after five years.

### Named mountains
- **Region and peak names**: every seed now has a region name (e.g. "Ember Range") and peak names, shown in New Game (with a map thumbnail), the HUD card tooltip, the title caption and the year report. Flavour only; deterministic and independent of the simulation.

### Landscape drawer and bug round
- **Build in any season**: every building, lift, path, road, piste, trail and landscape item can be placed in any season (it always could in the rules; the season badges, dimming and "not usable until" wording read like a lock and are now plain hints). Releasing a piste stroke over the slope-profile card now still ends the stroke. The Landscape drawer now uses the same cards, hover cards, key badges and select controls as the other drawers.
- **Landscape drawer** (`docs/landscaping.md`): dig and fill ponds (unlock at resort level 2), boulders and trees, and garden decor (bench, lamp, flower bed, hedge, fence, wall, fountain). Undoable, saved, ponds freeze in winter.
- **Trees live in one place**: planting and clearing trees (species, density, brush) are only in Landscape > Nature; the Terrain drawer is terraforming only. Keys 1/2, G and [ ] work as before while a tree tool is active.
- **Decor polish**: the bench is now a real slatted park bench (backrest, armrests, iron frames) and the lamp post a proper park lamp (plinth, tapered pole, glowing lantern); the Landscape drawer no longer repeats the Terrain drawer's tools (terraforming lives in **Terrain** only).
- **Fixes**: *Show me* on the level-up card and goals always lands on the right drawer card with a highlight; hiking and biking trails can be painted in winter; the starter resort no longer has a decorative parking pad (a real Parking building instead); dock crash, roof snow and coplanar flicker fixes.
- **Website and guide**: Landscape section in *Building*, new screenshots (`ui-landscape`, `landscape-pond`), re-shot Almabtrieb and Staff pictures, regenerated unlock tables.

### M5.4: depth (staff, festivals, stories, rivals, build tools)
- **Staff** (`docs/staff.md`): a compact **Staff** tab in the Operations drawer with four crews (instructors, patrol, groomers, lift operators), wage level and morale; Auto by default, which keeps the simulation bit-identical to before. Six one-off **training courses** (instructors, patrol, snowcats, lift mechanics, rangers, hospitality), one at a time, each with a cost, training days and a small upkeep.
- **Events and festivals** (`docs/festivals.md`): an Events calendar in the Marketing drawer. Book a Christmas Market, Winter Carnival, Summer Music Festival or World Cup race; the Almabtrieb, New Year, critic visits (announced three days ahead) and powder days happen by themselves. Every running festival **visibly dresses the village** (bunting, flags, banners with the festival name, market stalls, a procession of decorated cows / costumed revellers / racers, a grandstand and finish arch for the World Cup) in 3 draw calls; restrained fireworks on New Year's Eve and festival finales (off with Feedback intensity Off).
- **Story guests** (`docs/stories.md`): a few arrivals carry a name and one wish; the inspector shows it with **Pin** and **Follow**. Observer only: a good resort grants wishes (small tip, one news line), a miss leaves one mild review.
- **Rivals, market standing and sustainability** (`docs/rivals.md`, `docs/rating.md`): two or three neighbouring resorts, your standing in the rating panel (bounded effect on arrivals, never in scenarios or the tutorial), a **region** row in the year report, a **sustainability** rating facet (energy per guest, trees felled vs planted, habitat; 8 % of the score) and the **Green Resort** award.
- **Build depth** (`docs/build-depth.md`): one undo / redo stack for every build action (placements, lifts, path / road / rail / piste strokes, bulldozing, terraform and planting drags), a **slope profile** card (altitude, difficulty colours, snowline) while drawing pistes or lifts, and **Suggest a run** (a snow-safe line on the fall line; nothing is built).
- **Fix: black runs.** Stored piste difficulty is 0..3 but was read as 1..4 with a clamp, so Green and Blue read the same and Black read as Red; the *Open a black run* goal was unreachable. Goals now read per-difficulty tile counts: **Paint an easy run** (green or blue) and **Green, blue and red runs** (mixed).
- **Fix: festival dressing never appeared in a real game.** Roads and paths carry occupancy flags, which the dressing treated as buildings. Only buildings and lifts block it now (regression test added).
- **Scene richness**: soft piste ground, village plazas, gardens, hedges and walls, curved paths, district roofs, better cables; a new **Ranger Rudi** avatar; wildlife paw emote; clearer hut status ("needs a footpath, road or piste next to it").
- **Playtest feedback**: snowmaking cannon spray, the game pauses while Settings (and other dialogs) are open, gentler summer (support loan), ten demo towns.
- **Website and guide**: new guide page *Events, guests' stories & the region*, a Staff section in *Operations & safety*, undo / redo and slope-profile text, generated festivals and staff-course tables (from `config/festivals.ts` / `config/staffUpgrades.ts`), landing section and facts, 11 new or re-shot screenshots (all screenshots re-shot).

### Website and player guide (one repo, one GitHub Pages deployment)
- **`site/`**: one-page landing (hero crossfade, features, unique-elements band, facts strip, keyboard-accessible screenshot gallery, FAQ), a **player guide** of 16 Markdown pages with callouts, TOC, prev/next and client-side search, all self-hosted (Nunito / Lilita One, no trackers, no external requests, ~12 kB CSS+JS).
- **Production layout**: website at `/`, the game (PWA, service worker scope + manifest) at `/play/`. `npm run build` is unchanged (standalone `dist/`); `npm run build:site` builds both into `dist-site/`. The dev URL (`vite dev` at `/`) is unchanged.
- **Generated tables that cannot drift**: keyboard shortcuts (from `KEY_BINDINGS`), levels, unlocks, lifts, campaigns, scenarios, trophies and cosmetics are rendered from the game's own config at build time (tests fail when a key is undocumented).
- **Regeneration pipeline**: `site/shots.json` manifest → `npm run site:shots` (QA harness, resumable with `--only` / `--missing`) → optimised WebP (640 / 1280 px) in `site/assets/shots/`. Manual workflow `site-shots.yml` regenerates them on ubuntu and uploads an artifact.
- **Checks**: `npm run site:check` (static crawler: links, anchors, images, alt, heading order, budgets), `npm run verify:site` (HTTP crawl under `/` and `/slopetycoon/`, game manifest/SW under `/play/`); `verify:pwa` takes `--dist` / `--no-404`. `pages.yml` deploys `dist-site`.
- Game: **Website & guide** link in About and **Player guide** link in Help (only when served under `/play/`).

### Less flicker when rotating / zooming
- **LOD hysteresis** (+-6 %) on every zoom threshold (trees, rocks, terrain far LOD, guest impostors): zooming near a threshold no longer toggles the level every frame (measured 23-115 flips in a 24-120 frame wobble -> 0).
- **Cross-fade between tree / rock levels** in the iso view: the new level is built first, then both fade per tree (stable per-instance hash, no screen noise) over 0.4 s: no more forest-wide flash, no holes.
- Terrain far-LOD swap on 256 maps is atomic (no holes, no double draw); cells just outside the view are built ahead, nearest the centre first; terrain shader noise (rock grain, flower dots, snow glints) fades before it gets sub-pixel.
- New `npm run flicker` measurement tool (oscillating pixels, pop events, LOD flips, heatmaps, contact sheets) and `docs/flicker.md`. Remaining: thin tree / fence geometry still shimmers a little (mesh pass later).

### Lifts: clearance over trees and buildings, seat off the cable axis
- **Cables no longer run through forests or roofs.** `validateLift` keeps the carrier bottom (`LiftParams.drop` measured from the meshes) 0.3 above the mature canopy of trees / shrubs, building roofs and other lifts' towers; towers get taller / denser to clear them. Trees the towers cannot clear are cut as a **forest lane** (default on, "Clear forest lane (L)" next to Auto-flatten; the preview says `Clears 34 trees under the line ($X)`, only trees within 1.8 tiles of the line, net of timber income). Off: `Cable would pass through trees: raise towers or clear a lane`. Roofs taller than 2.0 are never overflown (`Cable would hit Base Lodge`); a chalet or shop roof is fine. Terrain clearance now also covers both strands and the carrier's real drop (gondolas hung below the ground before). Docs: `docs/lifts-clearance.md`.
- **Plant tool** refuses trees whose mature crown would reach an existing lift cable.
- Lazily maintained tree obstacle map (dirty prop chunks) keeps validation ~1 ms; success rates are unchanged with lane clearing on (T-bar 91.3 %, chair 94.5 %, gondola 95.5 %, cable car 95.3 % in forest vs 91.7 / 95.0 / 95.9 / 95.5 before).
- **Ride-along / walk-mode lift boarding**: the rider's seat is now on the chair (outer half, per-guest seat) instead of on the cable axis, so towers pass beside you, not through your head (`docs/ride-along.md`).

### Demo towns (title screen + debug menu)
- **Ten demo town archetypes** (`src/game/demoTowns.ts`, `docs/demo-towns.md`): Alpine Village, Family Valley, Luxury Resort, Summer Hiking Hub, Lakeside Beach Town, Snow Fortress, Big Mountain (256: funicular, cable car + six more lifts), Cosy Hut Hamlet, Festival Town, Rescue Base. Built through the real placement / lift / piste APIs relative to the terrain (anchors + site scoring + seeded variation), valid on any map size / seed; vetted seeds in `src/config/townSeeds.ts` (`npm run analysis:towns`).
- **Title screen**: every start shows a random vetted town (never the previous one), season from the town, a camera that visits what the town is about (farm, beach, heli pad, altiport, festival bar...), a corner caption and **Shuffle** (Space / N). `?town=<id>&townseed=<n>` for QA. Large 256 town only on capable devices.
- **Debug menu**: town select (+ Random nice town), seed + dice, Build town (two-click), Reset map, checklist of what was built / failed; console `__slope.populateTown(id?, seed?)`.

### M5.3 playtest feedback: time and level pacing
- **Top speed 10×** (was 8×): buttons 1× / 3× / 10× = a game day of 150 / 50 / 15 s. With fast nights a 180-day year is about **33 min** at 10× (was 56 min at 8×), a 60-day winter about 11 min.
- **Skip to…** (fast-forward): the ⏭ button next to the speed buttons (and **K** for the next month) runs the simulation as fast as the machine allows: Next month, Next season, Next event. A pill shows progress and ETA; Esc, Space or any click cancels. It stops by itself on important news (critical incident, stranded guests, bankruptcy / debt warnings, level-up, goal chapter, scenario end, year report), never while a dialog is open, never in ride-along / walk / photo mode or the tutorial, and pauses while the tab is hidden. While it runs the view redraws at about 10 fps with point guests, no popups / particles, sound ducked, and month autosaves collapse into one. The simulation is unchanged: N ticks fast-forwarded give the identical state as N ticks at normal speed.
- **Level pacing about 30 % sooner**: on the bot L3 now arrives ~30 days in (mid first winter; was ~50) and L4 at the end of the first year / early year 2 (was late year 2); L5 / L6 scaled alike.
- Scenario deadlines show their real-time length at 1× / 3× / 10× (tooltips).

### M5.3: balance and playtest readiness (Task 18)
- **Career**: a small hill now grows into an alpine destination: resort levels 1-6, nine big items unlock on the way (the basics are never locked). On the balance bot the second level arrives in the first week, the third at the end of the first winter and the fourth in year 2. Old saves still load as Sandbox.
- **Scenarios**: six hand-made challenges with medals; the bot reaches bronze on all of them. **Resort of the Year** report at the end of every in-game year (about 33 minutes at 10x with fast nights); **40 achievements**, a trophy shelf and 13 cosmetic rewards.
- Checked: all suites green, observers cost well under a millisecond per game day, saves grow by about 24 KB. Playtest checklist: `docs/playtest-m53.md`.
- Small layout fixes: the Settings columns no longer touch the dialog edge, the main menu fits 1000x700 with the new Scenarios / Trophies buttons, the Buildings tab strip fades at its edge.

### M5.3: achievements, trophy shelf and cosmetic rewards (Task 16)
- **40 achievements** (`src/config/achievements.ts`, data-driven, 3 tiers: common / notable / rare; 4 hidden; scopes any / career / scenario) with pure event trackers (`src/sim/meta/Achievements.ts`): counters, thresholds, streaks, windows, distinct sets, year-report and scenario-medal trackers. Observer only: no RNG, never writes the sim, `stateHash` unchanged (the per-game `achievementsRun` save module is flagged `observer`). Sandbox games cannot earn career / scenario achievements and tag the rest `sandbox`.
- **Profile**: `ProfileStore` v2 holds unlock records, lifetime counters (guests across games, photos, walked metres...) and cosmetics; survives deleting save slots; **Reset profile** (Settings > Cosmetics, with confirmation) clears achievements, cosmetics and scenario medals, never saves.
- **Feedback**: one small iconed toast per unlock (max one per 10 s, held during the tutorial) with the quiet chime; confetti only for rare tier-3 unlocks and only when the feedback policy allows it.
- **Trophy shelf** (`st-trophies`, main menu / pause menu / Settings): summary, scenario medals, filters, cards with progress bars, `???` for hidden ones.
- **Cosmetics** (Settings > Cosmetics, live, defaults unchanged): 5 building palettes, 4 village bunting sets, 3 premium photo frames (Alpine badge, Film noir, Gold frame), 4 lift chair colours; each unlocked by one achievement. New icons: trophy, star, lift, cross, coin, paw, medal.
- Debug `__slope.achievements.unlock(id)`. `docs/achievements.md`.

### M5.3: scenarios, medals and the local profile (Task 15)
- **Six shipped scenarios** (`src/config/scenarios/*.json`): First Tracks, Family Valley, Powder Dreams, Summer Escape, Alpine Giant, Safe Slopes, each with a fixed scanned seed, a concept-fitting terrain preset, rules (snowfall, weather, guest mix, costs, loans, starting debt, bears, incident / avalanche bias), objectives with weights, a deadline in game days, bronze / silver / gold medals and a score (objective points + speed + margin). Picker: main menu **Scenarios** or the New Game **Scenarios** tab; starts via `?scenario=<id>`. No import / export / sharing (D8).
- **Engine**: `ScenarioDef` JSON schema with a strict validator (unknown keys, ranges, building / fact / lift references, deadlines), `ScenarioRunner` (daily, deterministic, events `scenario:objective` / `scenario:finished`), save module `scenario` (old saves have none), `st-scenario-card` (replaces the goals card; deadline countdown in the game calendar, objective bars, **Finish now**), win / lose dialog (auto-pause, medal, breakdown, previous best, *Continue playing (sandbox mode)* / Retry / Back to menu).
- **Profile** (`ProfileStore`, IndexedDB `slope-profile`, LocalStorage fallback): best medal / score / time and attempts per scenario; safe against corruption and quota; separate from the save slots; has an `achievements` namespace for Task 16.
- **Bot policies** per scenario (`src/game/botPolicies.ts`): the bot reaches bronze on all six (never gold). Seed scan + calibration scripts in `scripts/analysis/`. `docs/scenarios.md`.

### M5.3: game modes, resort levels, selective unlocks (Task 14)
- **Career (default) / Sandbox**: New Game "Game mode" radio (Career preselected), `?mode=career|sandbox`, stored in the save (`config.mode` + new `progression` module). **Old saves load as Sandbox** (everything unlocked).
- **Resort level L1-L6** from stars, lifetime guests, best day, profit months, goal chapters and 12-month profit (`src/config/progression.ts`, `src/sim/progression/Progression.ts`); evaluated daily and latched. Calibrated to the balance bot: L4 in year 2 on every map size.
- **9 gated items** (`src/config/unlocks.ts`): 6-seat chair + 6-person gondola (L2), funicular (L3), helipad + 10-person gondola + 8-seat bubble chair (L4), cable car + altiport + VIP campaign (L5). Everything else, the basics, safety and the tutorial chain stay always available. Validators (`validatePlacement`, `validateLift`, `Marketing`) return `Unlocks at level N: Name` and `placeBuilding` / `placeLift` refuse locked items (sim-side). The tutorial runs with `unlockAll`; the starter / demo resort builders bypass the gate; the bot has `respectUnlocks`.
- **UI**: gold "L4" lock badges + level reason in the Buildings / Lifts drawers, locked Marketing cards, a level chip + level panel in the Goals card (progress bar, missing criteria, next unlocks), HUD tooltip, a single confetti burst + news row + small "Level N" card with Show me per new item.
- Debug `__slope.progression.setLevel(n)`. `docs/progression.md`, `scripts/analysis/progressionCalibrate.ts`.

### M5.3: Resort of the Year report (Task 17)
- **Year-end report** (`st-year-report`): when an in-game year (180 days) ends a dialog shows the headline ("Resort of the Year: Silver"), cover photo, four stat tiles with year-over-year chips, nine award medals (bronze / silver / gold), three charts (profit per month, rating, guests per month) and highlights (best / toughest month, busiest day, best season, top earner, safety record, snowiest week, longest warm spell, wildlife, goals, level). It pauses the game while open and restores the previous speed on close (never during the tutorial, the title demo or after bankruptcy; it queues behind other dialogs). **Remind me later** / Esc keep it in **Finance > Reports** (past 10 reports with their covers). Settings > Gameplay > **Year-end report** switches the dialog off. The last month's card says "Year report ready".
- **Save image**: composes a 1200x675 PNG (cover, headline, stat tiles, medals) on a canvas and downloads it locally. No share button, link or code (D8; `tests/repo/noSharing.test.ts` covers the new files).
- **Cover**: a small framed shot of the current iso camera (sky painted, centre-cropped to 16:9, JPEG <= 30 kB) taken through the photo-mode export code; skipped without WebGL (a gradient cover is drawn).
- **StatsHistory** (`src/sim/meta/StatsHistory.ts`): daily ring buffer of the last 360 days (guests, family arrivals, peak guests, income / expenses by category, rating, happiness, incidents, runs, snow depth, skiable share, piste quality, weather, temperature, queue minutes, wildlife) with series / summary / monthly / year queries (shared with the statistics screen, Task 30). Read-only observer driven by `Economy.onDayClosed`; saved as `stats` v1.
- **Awards** (`src/config/yearAwards.ts`): data-driven, tiers from a ratio against regional baselines behind a `BaselineProvider` interface (rivals replace the static table in Task 23). `docs/year-report.md`.
- Save modules `stats`, `yearReports` (old saves load empty); event `year:report`; debug `__slope.stats.demoYear()`, `__slope.yearReport.show()`.

### Time flow: 150 s day, 1x / 3x / 8x, comfortable agent speeds, 15-day months (user feedback: "everything is too fast")
- **Pacing**: a game day lasts 150 s at 1x (was 24 s); speed buttons are now **1x / 3x / 8x** (day 150 / 50 / 19 s; 1.6 / 4.8 / 12.8 ticks/s, max tick rate 40 -> 13). Space pauses, `+` / `-` cycle the speeds. Fast nights stay x3.
- **Agent speeds** (per tick, see `docs/time-flow.md` section 8): walk 2.5 / 3.4 / 5.0 tiles per tick by map size (4 / 5.5 / 8 tiles/s on screen, was 90), hike 1.9, bike 3.1, ski 6.25 / flat 1.4, cars / buses / trains / planes 5 / 3.75 / 7.5 / 12.5, patrol sled 5 / walker 1.25, helicopter 9.4, snowcat 1.9 / 3.75, fauna / livestock / wildlife x6.25 (same on-screen speed as before). Skiers run at 8-12 tiles/s (was 100-130). Lifts, excursions and the sim logic are unchanged.
- **Calendar**: months are 15 days long (180-day year: spring 30, summer 60, autumn 30, winter 60 days), so a winter takes 150 min at 1x and **18.75 min at 8x**. Snowline / daylight curves are keyed by year fraction, melt per degree-day x2, tree growth, holidays, debt day limits and the season pass price (300) scale with it; loan / overdraft rates are halved per month so annual economics keep their proportions (bot balance: profit by year 2 on every map). `SAVE_FORMAT_VERSION` 2 with a calendar migration (old saves load with the same month / season).
- **Render**: guests are drawn along their real path between ticks (no more corner cutting over buildings / water: 0 vs 94-303 sampled crossings), gait phase is real-time based (no slow-down with the long day), tick-rate aware smoothing for sleds / snowcats / helicopters / rangers, guests become cheap impostor points at 8x in the iso view.
- **Ride-along slow motion** (setting still on by default) is target-speed based: the followed guest never looks faster than ~9 tiles/s, so it does nothing for skiers at 1x and slows the game at 3x / 8x.
- Tests: pacing / calendar / seasons-reachable / ride factor / gait / path interpolation / impostor tests (`tests/core/timeModel.test.ts`), on-screen speed budget per map size (`tests/sim/guests/ScreenSpeed.test.ts`), calendar save migration (`tests/persist/calendarMigration.test.ts`); old day-number tests moved to the 180-day year. Analysis harness: `npm run analysis:timeflow` with models `M0` (old) / `I` (implemented).

### Walk mode: start on a path, Street-View drop, no mouse capture, rough edges (user feedback)
- **Start position**: V / the dock's Walk button enter on the nearest footpath (roads count 6 tiles farther, rail never) to the iso view centre within 24 tiles, validated with the walker's own collision world (never in a trunk / solid tile); else in front of the Base Lodge door; else the nearest free tile to the village centre. Faces the nearest building (2-14 tiles away) or along the path. A path tile with a wall within 2 tiles costs +4 so you start with a view, not a wall (`walkStart.ts`, pure, deterministic; 20 seeds x 64 and 5 x 128 tested).
- **Choose start (Street View style)**: Shift+V or a click on the top-bar Walk button opens drop mode: a pegman figure follows the cursor, a ring draped on the terrain shows the tile (green = walkable, red = blocked with a dim snap ring on the nearest free tile), click to drop in, Enter = nearest path, Esc cancels. The Walk button can also be dragged onto the map and released to drop. **T** while walking = teleport: bird's-eye drop (Esc goes back to where you were). Inspector "Walk here" unchanged.
- **Mouse**: default is now **drag to look** (hold the left button; no pointer lock, the cursor stays free and is hidden only while dragging, screenshots / OS shortcuts work). Settings > Gameplay "Walk: mouse look: Drag (default) / Pointer lock" (`slope.walk.v1.mouseLook`); in lock mode Alt / Tab frees the mouse until the next click, Esc leaves walk mode, the HUD shows "Alt: free mouse".
- **Rough edges**: collision for lamp posts, benches, planters and hedge shrubs of the village decor (one `buildWalkWorld()`: Occupancy, water + bridges, trunks / rocks, decor); farm / pasture fences were already solid (inside the building footprint). Spawn / teleport push-outs no longer register as speed (no spike, no stray footstep). Guests and animals softly push you out of their personal space (0.4 tiles). Animals within 6 tiles shy away from the walker (display offset only: the sim never sees the walker, `stateHash` unchanged). Windows and lamp glass glow warm amber at dusk (near view). Forest wind shelter: the wind bed drops up to 30 % with >= 10 tree trunks within 6 tiles of the walker (audio probe `shelter`).
- Harness: `--walk-start default|choose:x,y`, `--walk-drop x,y` (drop marker shot). `docs/walk-mode.md`, `docs/playtest-m52.md`.

### M5.2: walk mode (Task 12, requested by the user)
- Walk mode (V, top-bar / View drawer button, **Walk here** in the building inspector): first-person on foot at 1.6 tiles/s (Shift = 3.2), mouse look with pointer lock (drag fallback), Space hops, terrain following on the true triangulated surface, 40 deg slope limit with a gentle slide, circle collision against buildings, lift stations / towers, lakes / streams (bridges are walkable), trees and rocks, map-edge clamp, substepped (no tunnelling). Esc / V restores the exact iso pose. Desktop only, render-only (`stateHash` unchanged, not saved). `docs/walk-mode.md`.
- E inspects the building / guest / animal in front (compact card) or boards a lift at its bottom station: a cosmetic ride on the real cable path at real pace, dropped at the top; closed lifts say why. The walker is not a sim guest (nothing is charged or queued).
- Footsteps by surface (snow, gravel, grass, wood, road: five quiet synthesized `Sfx` recipes) with cadence from distance walked; the walker is the audio listener (near-field crowd / lift / birds / water via `AMB.walkZoom`).
- P in walk mode opens photo mode at the walker's eye and returns to walking. View state machine: iso <-> walk, walk <-> photo legal, ride <-> walk illegal.
- Settings > Gameplay: walk mouse sensitivity (0.5-2x), FOV (60-100), invert Y, head bob, run toggle (`slope.walk.v1`). Walk HUD variant (location, altitude, compass, hint, crosshair, prompts, info card).
- Harness: `--view walk --walk-at --walk-yaw --walk-pitch --walk-script`; `npm run perf:ground` walk rows (178 draw calls on 128 med).

### M5.2: ground-level views readiness (Task 13)
- Ride rig scale fix: figures are drawn 0.52 units tall (not the assumed 1.15), eye heights are now ~0.9 x that (ski 0.47, board 0.45, foot 0.47, bike 0.50; were 0.98 / 0.95 / 1.02 / 0.92) so the camera is at head height of the guests next to you; `FIGURE_HEIGHT` = 0.52 with tests; chair / gondola eyes checked against the seat / cabin geometry (unchanged); iso untouched.
- Building roofs (all `roof` layers) now dither away within 3 tiles of a ground camera (`uNearHide`, like station roofs); tree cross-fade narrowed (TREE_FADE_W 4 -> 3); a capped near tree / rock cell now keeps the NEAREST instances to the camera instead of the first in storage order.
- Graphics quality caps for ground views (`QUALITY_PRESETS[q].ground`): near-LOD radius, near tree / rock caps, near figure count, fog range, terrain detail texture; low turns the near LOD off.
- Settings > Gameplay: "Ride-along slow motion" (default On).
- `npm run perf:ground` (draw calls / triangles / JS update time in ride and photo on 64 / 128 / 256; budget <= 350 draw calls on 128), `docs/ground-level.md`, `docs/playtest-m52.md`, ride + photo shots in the shot / ui suites.

### M5.2: close-up LOD (ground cameras only; iso is unchanged)
- Near variants selected by the pure `nearLod(cameraKind, distance)` (`src/render/lod/nearLod.ts`): orthographic cameras always get the base level, ground cameras get `near` < 6 tiles (60 m), `mid` < 20, `far`, with hysteresis. Figures: the 40 nearest guests use a detailed mesh (mittens, boot soles, collar + zip, goggles + strap, helmet vent, hair volume, pole baskets, ski / snowboard bindings, pack yoke; <= 400 triangles). Lifts within 6 tiles swap to chairs with a curved backrest / piping / grip jaws / safety-bar handles, gondola / cable-car / funicular interiors (floor, benches, pole), towers with sheave plates and rungs, and a round, light, spiral-striped cable (the flat dark band is gone). Station roofs and canopies dither away within 3 tiles of the camera.
- Trees within ~80 m use higher-poly crowns (12 segments, noise displacement, ridged bark trunks, branch bundles; instance cap per cell), rocks get 500 facets, and all tree / rock bands now cross-fade with complementary stipple masks (no popping). Terrain gets a procedural micro-detail (albedo grain, normal ripple, crack specks, close-range crystal glints) that fades out beyond ~45 m and is exactly zero in iso.
- Debug: `__slope.view.freeCam(x, y, z, yaw, pitch)` and `--vjs` in the shot harness.

### M5.2: photo mode
- Photo mode (P, camera button in the top bar, View drawer): free orbit camera with FOV 20-90, render-only time of day and snow / rain toggle, filters (Warm, Cool, Vivid, Mono, Vintage), vignette, frames (thin border, Polaroid, film strip), aspect presets and a Hero shot. UI is hidden except a compact collapsible panel. The game pauses while composing (optional), and leaving restores the previous view exactly. `stateHash` is unaffected.
- Save photo = a PNG download to your device (sky and fog painted into the export, 1x / 2x clamped to the GPU and memory limits) plus a quiet shutter sound. The newest 30 photos stay in a local, device-only gallery (IndexedDB database `slope-photos`, separate from the saves). No sharing features. `docs/photo-mode.md`.

### M5.1: a calmer, friendlier game
- Incidents are never fatal: critical cases end in hospitalisation (a heavier safety penalty), trapped skiers are dug out or hospitalised, long lift strands end in an evacuation. News now says Rescued / Dug out / Hospitalised / Evacuated. Old saves migrate automatically.
- Quiet feedback layer: small `+$` popups for notable sales, build puffs, and confetti only for major milestones. Settings > Gameplay > *Feedback intensity* (Off / Subtle / Lively). Subtle is the default. Reduced motion tones everything down. See `docs/fun-feedback.md`.
- Occasional guest emotes (hungry, cold, tired, happy, angry) and a small star-change chip next to the rating in the HUD.
- A short career of 20 goals in four chapters, three shown at a time, each with a small cash grant and a "Show me" button.
- Advisor "Ranger Rudi": an Advice badge with ranked, plain-spoken suggestions you can dismiss.
- Guest reviews in a new Reviews tab of the news panel: mostly plain feedback, with the odd light remark.
- "Welcome back" recap after Continue, and an optional month-end summary card.
- Undo (Ctrl+Z / the undo button) for recent placements and bulldozing.
- Accessibility: text size 90 to 130 %, reduced motion, month-end summary toggle.
- Quieter wind and snow ambience at default settings.
- The game now reports version 0.1.0.
- Known gaps: the scared emote for animal sightings is not wired up yet; goal grants only show as quiet news rows; audio levels have not yet been checked by ear.
- Dev: a headless micro-benchmark for the feedback layer (`tests/perf/feedbackLayer.test.ts`), grant checks in the balance sweep, UI suite shots for Reviews and settings at 1920.

### Fixed (M5.1)
- At narrow window widths the Advice badge covered the first build-drawer card; it is now a small corner badge.

### Added
- UI overhaul (`docs/ui-kit.md`, `docs/fonts.md`): self-hosted fonts **Nunito** (UI, variable 400-800) and **Lilita One** (titles / logo), OFL, preloaded, precached (offline), `--font-ui` / `--font-display` tokens, tabular numerals; no requests to Google (`verify:pwa` checks).
- Shared UI kit in `BASE_CSS`: buttons (primary / danger / ghost / icon), fields, checkbox + toggle, range sliders, tabs, scrollbars, `data-tip` tooltips, `kbd`, focus rings. Dev page `/?uikit=1`.
- `st-select`: themed dropdown with a keyboard-navigable listbox popup (arrows / Enter / Esc / typeahead, ARIA, outside-click) replacing every native `<select>` (top bar, New game, Operations, Debug, News, Dock, Lift inspector). Tests: `tests/ui-dom/select.test.ts`.
- One dialog system (`src/ui/modal.ts`, `st-modal`): same frame (icon + title + ✕, scrolling body, footer), widths sm 420 / md 640 / lg 920, a single stack with z-order, Esc closes only the top dialog, focus trap + restore, backdrop click. New Game, Save / Load, Settings, Help, About, Pause, confirms and the bankruptcy screen all use it; the main menu is a screen underneath.
- Procedural logo (`src/ui/logo.ts`): full / badge / mark / wordmark SVG, used in the main menu, About, boot splash, favicon and the PWA icons (rasterised from the same geometry by `scripts/gen-icons.ts` with the installed Chrome, procedural fallback). Boot splash with 'Loading…'.
- Save discoverability: **Save** button in the top bar (tooltip 'Save game (Ctrl+S) · saved 2 min ago'), **Ctrl+S**, 'Save game' / 'Load game' in the pause menu, Save / Load tabs (Save first) in the dialog, 'Game saved' toast, ⌂ Menu now opens the main menu as a screen over the paused game (Resume, Save game, Load game, New game, Settings, Help, About, Quit to title).
- Settings dialog with sections Audio / Graphics (quality dropdown) / Gameplay (fast nights, hints, replay tutorial, unmute news) / Accessibility; reachable from the menu, top bar and pause menu.

### Changed
- **New games always start with a fresh random seed** (shown as a readable name like Alpine-Fox-1234, editable, 🎲 re-rolls); a URL without `?seed=` is random too (`parseConfig(params, rnd)`); only explicit seeds, the tutorial (61) and tests are fixed.
- Main menu: logo on top and a 320 px button column with icons instead of full-width flat bars. `#ui` now has `z-index:22` (above the title-demo vignette / blur, below its fade) which fixed the blurred / veiled menu; tooltips use z-index 30.
- Sign textures use Nunito.
- Web manifest `background_color` matches the splash (#1d3b6e).

### Fixed
- Save / Load (and Settings) opened behind or beside the main menu card; Settings appeared in a different place than the other dialogs.

### Added
- Winter evenings (`sim/Evening.ts`, `EVENING` in `config/balance.ts`, `docs/balance.md` 'Evenings'): hourly demand curves for food/drink venues per season (winter après bump from 16:00 + dinner peak 18:30-21:00; summer lunch peak 12:00 + terrace evenings 18:30-22:00), venue opening hours (08:00 - 23:00 winter / 22:30 summer, evening-shift staff cost, 15 % evening premium on prices), overnight guests stay active until ~22:30 (dinner, drinks, ice rink, then back to the lodging), and 20-35 % of winter day guests stay for après-ski until 19:00-20:00. New per-guest `eve` counter (saved). Inspector shows each venue's busiest hour.
- Après-Ski Bar (Services, 4x3, $7,000, staff 4, capacity 70, road or path): own `bars` ledger line, price key `apresBar`, glowing string-light mesh, chimney smoke, catalog/placement docs and tests.
- Marketing campaigns have hard prerequisites (`Marketing.canStart`), shown as a ✓/✗ list with a disabled Start button; running campaigns pause when one disappears and are cancelled after 3 days (`marketing:cancelled`). See `docs/marketing-pricing.md`.
- 'Go to' for location-specific warnings: news rows get a '⌖ Go to' button and critical/important toasts a 'Go to' action (avalanche, wildlife, incidents, stranded riders, lift breakdowns / closures, attraction closures, inactive buildings). The camera glides there (`CameraController.focusOn`), buildings are selected and a pulsing marker ring is shown. `NewsItem.focus`.
- `ui/text.ts` (`sentence`, `title`, `displayName`, `humanizeId`) and a message audit test: news, toasts, reasons, placement text, campaign labels and tutorial strings start uppercase and never leak raw ids.

### Fixed
- Warnings showed raw ids and lowercase reasons ('cafe closed. no snow at 1,450 m'); they now read 'Café closed. No snow at 1,450 m'.

### Added
- GitHub Pages hosting: `.github/workflows/pages.yml` (deploy on push to `main`), `ci.yml` (PRs), `extra-tests.yml` (manual perf/balance), `public/.nojekyll`, generated `dist/404.html` (redirect, not precached), `.gitattributes`, `.editorconfig`, `.nvmrc`. Scripts: `build:pages`, `deploy:check`, `preview:pages` (subpath server), `deploy:gh-pages` (manual branch deploy, `--dry-run`), `release`, `verify:pwa -- --base /repo/`. See `docs/deploy.md`.

### Added
- Hiking excursions (`sim/guests/Excursion.ts`, `TrailGoals.ts`, `docs/hiking.md`): hikers/bikers commit to a route and walk it in compressed game time (1.5-4.5 h, map-scale independent, O(1) per tick), with a stop at the goal (+ hut lunch), dusk fit, trail-closure and bear turn-backs and save/load. Trail goals are scored by appeal (altitude, huts, summits, lift tops, fitness, daylight, safety) with a pull to the top third; hikers/bikers ride the foot/bike lift up first. Top-third share of hikers 19/13/1 % -> 53/54/34 % (64/128/256). New 'Hiker lift ticket' price (`hikerPass`).
- Mountain Hut beds (12) and overnight treks: ~15 % of solo/couple/adventure guests book a bed (`night:mountainHut`, default $45), walk up, sleep in the hut (hidden) and walk down the next morning; bed counts in the hut inspector and the guest inspector shows 'On excursion: ... (45% . ETA 1h40)'.
- Seasonal daylight (`sim/Daylight.ts`): sunrise/sunset follow the year (winter 07:45-16:45, summer 05:15-20:45). Lighting sun path and dusk/dawn glow, fast nights, guest arrival window and day-guest leave time, lift schedules ('Auto (daylight)' default), grooming window, ambience/music/church bell and the HUD season tooltip all follow the sun. See `docs/ski-exploration.md`.
- Skier exploration: per-guest lift memory (novelty), a chosen line (via tile) per run scored by crowd/novelty/difficulty, faster skiing/walking and shorter pauses (about 2x the runs per day, 2-3x more distinct pistes per skier), 'Piste traffic' overlay and 'runs today' in the piste inspector. `npm run analysis:ski`.
- Bears roam visibly: den + territory, rest/wander/forage cycle, winter hibernation, hungry autumn raids towards buildings, mother + cub, 'bear sighted' paw marker; 1-3 / 2-4 / 4-8 bears on 64 / 128 / 256 maps.
- Bear threat field scares guests (happiness, 'Saw a bear!', activity aborted), steers hikers/bikers/attractions away (lost trail revenue), and feeds a decaying wildlife-scare level that lowers arrivals and the Safety rating. New *Wildlife threat* and *Ranger coverage* overlays; events `wildlife:scare`, `wildlife:hazed`, `wildlife:relocated`.
- Ranger Station (Safety & Ops, $9,000): deterrence, ranger ATV response (haze, then tranquilise + relocate repeat offenders), bear-proof bins, inspector with rangers +/- and 'prevented scares this month'. See `docs/nature.md`.

## [0.1.0] - 2026-10-23 (pre-release)

First tagged pre-release; previously labelled 0.9.0 internally. Playtest build, not a 1.0. Built in four phases, each approved after a human playtest.

### Highlights

- The first playable release: build lifts, pistes, paths and buildings on a procedural mountain.
- Guests ski, eat, rest and rate your resort; money, loans and seasons keep the economy honest.
- Everything is generated in code, works offline and saves on your device.

### Added

#### Phase 1: engine, terrain, tools
- Tile grid with vertex heights, occupancy and tile types; isometric camera (WASD pan, 90° and continuous rotation, zoom).
- Seeded procedural terrain with presets, lakes, streams (`Streams.ts`), forests and rocks; named seeds; map sizes 64 / 128 / 256.
- Chunked terrain meshes with procedural grass / rock / snow textures, snowline blending and far-LOD macro meshes; instanced trees and rocks with LOD; water shader.
- Picking and terraform tools (raise / lower / flatten, corner and area), minimal UI shell and debug panel.

#### Phase 2: construction
- Building catalog and procedural meshes (see `docs/models.md`, gallery key B); grid-snapped placement with rotation, bulldoze, dependency locking and range rules (`docs/placement-rules.md`).
- Paths, pistes, roads and rail; piste difficulty by slope.
- Lifts: stations, auto-placed towers, cables and moving carriers; variants (including funicular), operating hours, breakdowns, energy cost (`docs/lift-ops-and-debt.md`).

#### Phase 3: simulation
- Tick loop, speeds 1x / 2x / 3x, calendar, season cycle, weather, altitude snowline and snow cover with melt; fast nights.
- Guests with needs and navigation, arrivals by road / rail / altiport, families, ski school and childcare, every winter and summer attraction.
- Economy: monthly finances, tickets, loans and debt, upkeep, wages; resort rating and notifications.
- Operations: nightly grooming and snowmaking, patrol and sled rescues, helicopter, avalanches, wildlife (bears, wolves) and warning signs, fauna, farms and livestock, planting, smoke.
- Performance pass (spatial hash, nav graph, time-sliced queues, instanced guest renderer, graphics presets; `docs/perf.md`).

#### Phase 4: release features
- Synthesized Web Audio ambience and effects, and generative seasonal music (`docs/audio.md`); audio settings panel.
- Marketing campaigns (Families, Budget, VIP, Summer Adventure, ...) and seasonal pricing menus with price elasticity (`docs/marketing-pricing.md`).
- Save system: SaveRegistry, gzip'd versioned envelope with CRC, migrations, IndexedDB with LocalStorage fallback, slots, quick save, rolling autosave, `.slope` export / import, `?continue=1` (`docs/saves.md`).
- PWA: manifest, procedural icons, hand-written service worker with versioned precache, update toast, offline indicator, install button (`docs/pwa.md`).
- Interactive tutorial with ranger assistant, "Show me" / "Do it for me", contextual hints (`docs/tutorial.md`).
- Title screen, New Game dialog (size, seed, preset, start season, difficulty, money, starter loan), pause menu, Help, About (shows the package version).
- Balance pass: arrival rates, starting money, energy, difficulty levels, size-independent arrival-to-ride time (`docs/balance.md`).
- Release tooling: `npm run size`, `npm run release:check`, `docs/release.md`.

### Fixed (notable playtest findings)
- Invisible lakes: water was never instantiated; wired, plus streams and wet-terrain attribute.
- Terrain made gentler and more varied per seed.
- Default tool is now *select* (terraforming only via the Terrain drawer).
- Help overlay and other full-screen children of `#ui` swallowed all clicks; click diagnostics added (dev builds only).
- Boot errors: custom-element constructors no longer set attributes; the bankrupt dialog ignored `[hidden]`; boot lodge mesh missing (BuildingsView now syncs all buildings); road meshes follow the terrain diagonal.
- Summer snow render bug: far-LOD terrain meshes never refreshed snow, and the debug slider did not change sim snow; snowline / melt curves retuned; start-season option.
- Pacing: the 180 s/day pace was reverted to 24 s/day at 1x; fast nights warp the quiet hours.
- News volume reduced (news quieting); lift and piste naming and a piste inspector added.
- Economy: arrival throttling and unrealistic early profits rebalanced; vehicles and guests no longer take hours to cross large maps.
- Persistence determinism issues found by the round-trip tests (rating guard, lift boarding windows, patrol / heli state, families, spatial hash).
- Production builds no longer log pointer diagnostics to the console; stale `TODO(networks)` comment removed.

### Known issues
See `docs/release.md` ("Known issues / unverified").
