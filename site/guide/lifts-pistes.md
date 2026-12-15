---
title: "Lifts & pistes"
seo: "Ski lift types and pistes – Slope Tycoon guide"
order: 4
summary: "The twelve lift types, mid-stations, towers and clearance, planned lift maintenance, pistes and runs, grooming and snowmaking."
description: "Slope Tycoon lifts and pistes: twelve lift types, mid-stations, towers and clearance, planned maintenance, pistes and runs, grooming and snowmaking."
screenshots: [ui-lifts-drawer, lift-midstation, runs-overlay, ui-runs-tab, snow-park, race-course, night-skiing]
---
## Lifts

{{fig:ui-lifts-drawer}}

A lift has a **bottom station** and a **top station**. The game places towers along the line and checks that the cable is neither too steep nor too long for the chosen type.

**Tower height is capped**: a T-bar tower may be at most 35 m tall, chairs 50 m, gondolas 60 m and a cable car 100 m, and a tower may never be taller than the longer of the two spans next to it. The game prefers **more, shorter towers** over a few tall ones, and tall towers get thicker poles. If a line cannot be done within the caps you see *Towers would need to be N m tall (max M m): shorten the span, clear the forest lane or pick another route*: move a station, cut a lane through the trees, or choose a different route.

{{gen:lifts}}

- **Fixed grip** lifts (T-bar, older chairs) are cheap but slow to board. **Detachable** lifts slow down in the station, so they load faster and run faster on the line.
- **Bubble** chairs and **cabins** keep guests warm and happy, and close less often in the wind.
- The **Chairlift (6-seat, high-speed)** (resort level 3, a teal station with wind visors on the chairs) is a detachable six-seater: it carries more than a quad on a long line, loads a little slower than the plain six-pack because its carriers sit further apart, and may have mid-stations.
- Only some lifts carry **bikes**, which matters in summer.
- In Career mode the biggest lifts unlock with your resort level (see [Career & scenarios](page:career)).

### Clearance

Cables must stay clear of what's underneath: trees, roofs and other lifts. The cable needs free air under the carrier, and stations always clear the trees in the first few tiles of approach. Your options:

- **Move** the line.
- Let the game **clear a forest lane** (it charges you for the trees).
- Choose a **taller lift type**, or avoid flying over big buildings (a lodge or an apartment block is always too tall, a small shop is fine).

The error message tells you what the cable would hit, for example *Cable would hit Base Lodge*.

### Mid-stations

{{fig:lift-midstation}}

A **gondola**, a **cable car** or a **detachable chair** (the quad, the six-seaters and the eight-seat bubble) can have one or two **mid-stations** on the way up. Select the built lift, press **Add mid-station** in the lift inspector and aim along the line: the ghost snaps to the nearest valid spot (up to four tiles away) and shows the price, the number of stations and the ride time, or says which segment is refused and why (*Mid-station site occupied*, *Segment 2: ...*). A click builds it; **Remove mid-station** takes it out again and gives back half of the extra cost. Both are one undo step, and the lift must be empty first (close it and let it run out).

- **What it costs**: a mid-station costs as much as a terminal, plus the extra cable and towers. The stations stand on the straight line between the two ends, on a levelled pad (auto-flatten charges it once), with the towers at least two tiles away.
- **No second ticket**: a guest pays the day pass once and can ride terminal to mid and mid to top without paying again.
- **Skiers** who just want a ride get off at the mid-station about a third of the time and take a run from there. **Hikers and bikers** pick the station nearest their goal and walk the trails from it, and the runs of a piste that starts at a mid-station are their own runs.
- **Gondolas and chairs** slow down in the station and keep their cadence; the **cable car** stops at every station, so a mid-station lowers its capacity. In walk mode you can board at any station except the top and get off at a mid-station with <kbd>E</kbd>.
- T-bars, fixed-grip chairs and the funicular cannot have mid-stations.

### Breakdowns, wind and fog

Lifts wear out and eventually break down, and a stormy wind closes lifts that are not wind-tolerant. A **Lift Maintenance Workshop** keeps them in shape. Closed lifts show up in the news and in Ranger Rudi's advice.

### Planned maintenance

Every lift gets an **annual service**. Open **Operations → Maintenance** to see them all: the policy (**Auto** or **Manual**), a **service window** per lift, last and next service, whether a lift is **overdue**, and a 30-day cost projection.

- **Auto** (the default) services winter lifts in **April** and summer-only lifts in **October**. You can pick a different month for any lift.
- A service **closes the lift for 2 to 3 days** (basic) or **5 to 7 days** (thorough, when its inspection level is thorough). It only starts once the lift is empty, and the news announces it the day before.
- It costs money (the *maintenance* line in Finance; cheaper with a Lift Workshop, shorter and cheaper with happy crews and the *Lift mechanics* course), restores the lift's condition, resets part of its age and lowers the breakdown risk until the next one.
- Skip it (policy **Manual**, or a missed window) and the lift shows **service overdue**: the breakdown risk rises and keeps rising (more than doubled after 90 days). Ranger Rudi warns you before winter.
- The lift inspector has the same information plus a **Service now** button with the cost.

Old saves load as Auto, with the service clock starting when you load.

## Pistes and runs

Paint pistes by **difficulty**: green (easy), blue, red and black. The game colours the snow and checks:

- **Connection**: a piste only counts if it reaches a lift station, and runs that don't connect to anything are flagged. Guests need a way up *and* a way down.
- **Steepness**: a piste's real slope decides how hard it feels. A “green” painted on a cliff is still a cliff.
- **Variety**: a good resort offers all difficulties; a goal asks for runs of green, blue and red, and an optional bonus goal pays out for a black run (never required).

Trails cross water and rails too: drag a hiking or MTB trail over a pond, stream or gap and a wooden hiking bridge or MTB bridge is built as part of the stroke; over rail the **Crossings** section lets you choose a level crossing or a footbridge / MTB ramp bridge ($900 / $1,100). Ski pistes stop at water and rail. See [Rails, crossings & bridges](page:rails-bridges).

> [!NOTE] **Hiking and biking trails can be painted all year**, including in deep winter: snow cover does not block them (they are just not used much until the snow melts).

### Runs

Strokes that touch are **not** one big piste. The network is split at **junctions** and **lift stations** into separate **runs**, each with its own name (*Blue Run 3*), difficulty (judged from that run's own tiles), length, vertical drop and slope. A wide piste is still one run. The names stay with a run when you extend, split or merge it, and you can rename any run in its inspector.

{{fig:runs-overlay}}

Press <kbd>O</kbd> (or use the **View** drawer) until you reach the **Runs** overlay: every run in its own colour with a label, junction and station tiles in white. The usual *Piste difficulty* overlay is unchanged.

{{fig:ui-runs-tab}}

**Operations → Runs** lists them all with level, length, drop, traffic today and this week, surface, when they were last groomed, the grooming order and the status. Click a run's name to fly to it.

- **Open / close** a run with the button in the table or the inspector. A closed run shows *Closed by you* and guests avoid it. Avalanche, wind and control closures only close the runs they touch.
- **Grooming order** per run: *Auto*, *Groom first* or *Never groom* (it is skipped in the night plan).
- **Routing**: at the top of a lift guests pick a run by how well its difficulty fits their skill, how crowded it is, its surface and their mood (unhappy skiers lean towards the easier run). Closed runs are never chosen, and nobody gets stuck if every run is closed.
- Ranger Rudi names the worst run ("Black Run 2 is icy") and shows it on the map. Goals count runs.

Old saves load with every run open and every grooming order on Auto.

### Snow parks and freestylers

A blue, red or black run of at least 100 m can be a **snow park** (unlocked at level 3). Open the run's inspector and press **Make a snow park** (or use the **Park** column in **Operations → Runs**); you need a Groomer Garage. Kickers, boxes and rails appear along the run by themselves. The snowcats shape the park when they groom it; a park nobody grooms, or that has seen a lot of riders, wears out (the inspector shows its shape), and a worn park draws fewer riders and more falls. **Freestylers** in magenta jackets come on winter days, ride the park on skis or a board, throw airs and pay a small fee. A **Halfpipe** (Recreation, level 3) beside the park adds a pipe and a few more riders. Rudi tells you when a run could be a park. Features keep clear of buildings such as snow cannons.

Book a **Park Jam day** from **Marketing**, **Events**: pick the park and a winter Saturday or Sunday (two days ahead, $2,500). The park closes to everyone else from 10:00 to 14:00, a field of riders is judged, guests come to watch and a sponsor pays; the winner and score appear in the news and in the run's inspector. A Park Jam day shares the one event day a week with race days. It is not the *Snowboard Park Jam* promotion, which only draws snowboarders (and, while it runs, a few more riders to your Park Jam day).

{{fig:snow-park}}

### Race courses and racers

A red or black run with at least 50 m of drop can be a **race course** (unlocked at level 3). Place a **Start Hut** beside the top of the run and a **Timing Hut** beside its foot (both in the building drawer, Recreation), then open the run's inspector and press **Make a race course** (or use the **Course** column in **Operations → Runs**). The button says what is missing: *Needs a Start Hut at the top*, *Needs a Timing Hut at the foot*, *Needs a red or black run*. Flags go up along the run by themselves, red and blue, and the Timing Hut shows a board with the best time and the number of racers today.

{{fig:race-course}}

**Racers** are a winter guest type that come to train on your course: they ski it faster, a few laps each, pay a small course fee on their first lap of the day and eat at your lodges. They like **fresh snow**: groom the course every night (set the run to *Groom first*) or fewer come; a **black** course draws more than a red one. Other skiers may still use the run. A closed course (by you, the weather or no snow) simply stops attracting racers. You can mark up to three courses. The huts are a small cost centre that pays back slowly, so build them for the look and the atmosphere, not for the money.

### Race days, spectators and sponsors

With a race course you can book a **Club Race**: open **Marketing**, find **Race day** in the Events panel, pick the course and a Saturday or Sunday in winter (at least two days ahead, one a week, $3,000). At 10:00 the run closes to everyone else with the reason *Race day*, a field of 20 to 30 racers starts, and at 14:00 the run opens again. The winner's time goes on the timing board (*RACE DAY - LIVE* while it runs, *WIN 1:12.4* for a few days after) and into the news. If the course is closed or no longer valid at 10:00, the race is cancelled and you get the fee back.

**Spectators** are your own guests: some walk to the Timing Hut, stand around the finish until 14:00 and are hungry afterwards, so the lodges, cafés and kiosks near the finish sell more. Up to 18 come to a club race on a red course and 28 on a black one. A race day brings a few more guests that day, and it earns clearly less than it costs: think of it as a show for the guests, not a money machine.

Every course gets one **sponsor**, a made-up Alpine company such as a cheese dairy, a ski-wax maker or a mountain bakery. It pays a little for each race, its name is on the board and in the news, and it gives the resort a very small rating boost (at most 0.05 stars) that fades over two weeks. The **World Cup** now needs a race course on a red or black run and is raced on it every day; a **black** course draws a bigger crowd.

### Night skiing

From resort level 2 you can **floodlight a run**: select it and press **Floodlit** (the masts, about $120 each, go up by themselves along the run; switching the lights off gives half back). A lift that starts at the top of that run then stays open until 20:00 by itself: every lift's **Evening** setting is **Auto** unless you change it. You can also pick **Off**, or 19:00, 20:00 or 21:00, and what you pick is never changed for you. Winter only.

- Some of the guests who stay on, and some of the overnight guests, ride under the lights. The ones who came for the day pay a small **evening ticket** (it is capped, so it never beats the day's takings by much).
- It is not free: the masts use power (green generators help), the evening shift costs staff, and the lit run is **groomed last** because the snowcats wait until the lift has stopped. While a lift runs its evening hours, runs that are not lit are closed as **Dark: not floodlit**.
- Only one run in three can be lit. A lift with evening hours but no lit run at its top stays closed in the evening and says so in its inspector. Auto only works while the lift's opening hours are on Auto (daylight).
- Time runs fast at night as always; it does not change for night skiing.

{{fig:night-skiing}}

### Slope profile and *Suggest a run*

While you drag a piste or place a lift a small **profile card** shows the ground as a side view: altitude over distance, coloured by difficulty tile by tile, with today's **snowline** as a dashed line, plus length, drop and the average and steepest gradient. It tells you before you pay whether a "green" run is really green and whether the bottom will be bare in warm weather.

**Suggest a run** (in the Pistes pane) highlights a line that starts at the top station of one of your lifts (preferring lifts without a piste yet, then those with the fewest) and runs down the fall line toward the base. It matches the difficulty chosen in the dock and keeps most of its length above the current snowline, with advice if the lower part may be bare. The advice names the lift it serves. With no lift yet it asks you to build one first. It only highlights: nothing is built or charged.

### Grooming and snow quality

Fresh snow turns bumpy and icy with traffic. **Grooming** restores it overnight. Build a **Groomer Garage** (and a **Snowcat Outpost** for far-off pistes) and the groomers work the slopes after dark. The inspector and the *Operations* drawer show how much of your piste network was groomed last night.

### Snowmaking


When natural snow is thin, build a **Reservoir** and **Snowmaking Cannons** (both under Buildings → Snow). Cannons only run when it is cold enough and the reservoir has water, and they add to your running costs. The **snowmaking overlay** (<kbd>O</kbd> cycles overlays) shows where they reach.

You decide when they run. **Operations → Lifts** has a **Snowmaking** row with a mode for the whole resort:

| Mode | What it does |
|---|---|
| **On** | The classic behaviour: cannons run whenever conditions allow. |
| **Off** | Every cannon is switched off. |
| **Auto** | Pause while the snowline is above your pistes or the daily high is above +4 °C, resume when it cools. |

*Turn all cannons off / on* is a one-click bulk switch, and every cannon has its own **On / Off** in its inspector. A switched-off cannon is **mothballed**: no energy, no water and only 15 % of its upkeep. The status line says why a cannon is idle (*Paused: snowline above this piste (1,420 m)*, *Off by you*, *Auto: waiting for cold*). Existing games default to **On**.

> [!TIP] If a piste is closed, click it. The inspector says whether it is lack of snow, an avalanche closure or no connection.

### Downhill courses (summer)

The same huts work on a **mountain-bike trail**. Paint a red or black bike trail with at least 50 m of drop, put a **Start Hut** beside its top and a **Timing Hut** beside its foot, then open **Operations**, **Runs** and switch the trail to a **Downhill** course (trails are listed with "(trail)" after their name). **Downhillers** are a summer guest type that ride the course in a few laps, pay a small course fee on their first lap of the day and eat at your lodges; they need an open lift that carries bikes. The trail must start at or below the top station of a lift that carries bikes and be connected to it (riders cannot ride uphill): otherwise the Runs row says "not usable: Riders cannot reach the top", Rudi points it out and no riders come. Downhillers wear orange jerseys, take the lift up and ride exactly your course down. A trail is never groomed, so there is nothing to keep up except that the trail stays clear of snow. If you remove the trail the course stays in the list as inactive until you rebuild it or unmark it, and each course keeps its "Downhill N" number. In summer you book a **Downhill Race** on a weekend instead of a Club Race from the same **Race day** section: the trail is closed to riders from 10:00 to 14:00, guests come to watch and the winner's time goes on the board.
