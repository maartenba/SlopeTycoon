---
title: "Building"
order: 3
summary: "Placing buildings, access rules, auto-flatten, rotating, undo and redo, bulldozing, the Terrain drawer, trees and the Landscape drawer (ponds, decor)."
description: "How to place buildings in Slope Tycoon: access rules, auto-flatten, rotating, undo and redo, bulldozing, terraforming, trees and the Landscape drawer."
screenshots: [ui-buildings-drawer, ui-landscape, ui-river-tool, river-rapids]
---
{{fig:ui-buildings-drawer}}

## The Buildings drawer

Buildings are grouped in seven tabs: **Services** (restaurants, cafés, the Mountain Hut, the Après-Ski Bar, shops, rental, parking, the Coffee Stand, the **Schirmbar** (see [The Schirmbar & your resort's name](page:schirmbar)), **Pizzeria**, **Bakery**, the **Tourist Office**, the **Chapel** and toilets, plus all lodging: chalets, apartments and the Small and Luxury hotels, see [Hotels & the coffee stand](page:hotels)), **Ski School & Kids** (the ski school, Magic Carpet, Kids Ground and Playground; the **Snow Tubing Park** is in Recreation, see [Sleighs, snowshoes & snowscooters](page:winter-adventures)), **Safety & Ops** (ski patrol, first aid, the **Medical Centre**, helipad, ranger station, groomer garage, lift workshop, snowcat outpost, warning signs), **Recreation** (the Ice Rink and Heated Terrace in winter; the summer attractions: campground, petting zoo, viewpoint, treehouse, quad base, climbing crag, rafting and canyoning bases, tackle & bait hut and fishing piers, **Skydive Centre**, **Launch Ramp** and **Landing Field**, boat rental, beach, Adventure Park, Stunt Park and Alpine Farm, see [Summer](page:summer); the sky activities and village services are in [Pizza, bakery, chapel & the sky](page:village-and-sky)), **Transport Hubs** (Train Station, Altiport, the **Grass Strip**, **Shuttle Bus Depot** and parking), **Utilities** (reservoir, snowmaking cannons) and **Energy** (solar, wind, hydro, biomass, nursery, recycling, Eco Centre: see [Operations & safety](page:operations)). Each card shows the price and a small **season tag** (a hint only: you can build anything in any season): some buildings only earn their keep in winter (ski school, Après-Ski Bar, Ice Rink, snowmaking cannons), some in summer (Adventure Park, beach, boat rental) and some all year. Hover a card for cost, upkeep, footprint and requirements. **Food places saturate**: guests share the same meals, so a second or third café, hut or lodge does not bring more guests and only adds running costs. When your newest food building serves hardly anybody on winter days, Rudi says so once (“You have more food buildings than guests can use”); demolishing it gives half the price back. The **Shuttle Bus Depot** runs buses to buildings that are too far to walk from the village (a Train Station or Altiport that is served by a depot counts as connected).

> [!TIP] Press <kbd>1</kbd>–<kbd>9</kbd> to pick the Nth card while the Buildings drawer is open.

## Placing

1. Pick a building. A ghost follows your cursor: **green** is fine, **red** is blocked, and a message tells you why.
2. Rotate with <kbd>R</kbd> (or <kbd>Shift</kbd>+<kbd>R</kbd> back). Press <kbd>F</kbd> to toggle **auto-flatten**.
3. Click to place. Hold <kbd>Shift</kbd> to place several in a row. <kbd>Esc</kbd> or right-click cancels.

### Auto-flatten

Most buildings need level ground. With auto-flatten on, the game plans a tidy cut-and-fill pad under the footprint (with a small retaining wall where needed) and charges you for it. The preview shows the cost; if you can't afford it the placement is refused. Trees on the footprint are cleared. Flattening never touches water, streams, other buildings or pistes.

## Access: “Not connected”

A building can always be *placed*, but it only *works* when it is reachable. What it needs is on its card and in the **Building reference** below: a footpath (a **road always counts as a footpath too**), a road, a rail line (the **Train Station** stands on the end of a rail line, with a footpath next to it), a **hiking trail** or a **piste next to it** (huts, toilets, the coffee stand, the café and a few more accept those, and the card says *a footpath, road, hiking trail or piste next to it*). A footpath or road must **share a side** with the building (a corner does not count) and be connected to the village road entrance. A building reached only on foot, by trail or by a piste edge, pays **25 % more upkeep** because supplies must be carried in. If it isn't connected, the inspector says **Not connected: needs …** and, for roads, points at the nearest road end. Ranger Rudi will also nag about it.

## Building reference

Every building, with its price, what connects it, where it may stand and when it unlocks (this table comes from the game's own data). Remote sites (first-aid hut, helipad, reservoir, cannons, signs) need no road at all.

{{gen:buildings}}

## Rails, crossings & bridges

Level crossings, the footbridge over the rail and bridges over streams have their own page: [Rails, crossings & bridges](page:rails-bridges).

## Undo and bulldoze

- <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes and <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> (or <kbd>Ctrl</kbd>+<kbd>Y</kbd>) redoes. **Everything you build is covered**: buildings, lifts, path / road / rail / piste strokes, bulldozing and even a whole terraform or tree-planting drag (one drag is one step). The last 10 actions are kept, and only on the same in-game day.
- Undo refuses, and tells you why, if guests are inside or riding, if the money isn't there or if the ground around it has changed. A new action clears the redo list.
- <kbd>X</kbd> or the **Bulldoze** button removes buildings, lifts, paths and pistes.

## Terrain and trees


The **Terrain** drawer is sculpting only. Like Buildings and Pistes it has a card rail on the left (raise, lower, flatten, smooth and more, each with an icon, a key badge and a hover card) and a control column on the right: the **target** (corner or area), **brush size**, the **maximum slope** and a live ghost showing the **cost and number of tiles** before you drag. Keys <kbd>1</kbd>–<kbd>4</kbd> pick a tool while the drawer is open, <kbd>[</kbd> <kbd>]</kbd> change the brush. Slopes can't be steeper than the maximum edge step you set. Trees are in the **Landscape** drawer, **Nature** tab: the **Plant** and **Clear** tools paint trees: saplings grow over about four months and never on pistes, paths, buildings or water. Felling forest and planting it back also feeds the *sustainability* bar of your rating (see [Events & the region](page:events)).

> [!NOTE] Lifts have their own tool: pick a lift type, click the bottom station, then the top station. More in [Lifts & pistes](page:lifts-pistes).

> [!TIP] **Build in any season.** Nothing is locked by the calendar: every building, lift, path, piste and landscape item can be placed in any season. The season badges are only hints about when something earns money.

## Landscape: water, terrain, nature and decor

The **Landscape** drawer is where the scenery lives: water, trees and decoration. **Trees are only here** (Nature tab); the Terrain drawer no longer has tree tools.

{{fig:ui-landscape}}

The **Landscape** drawer (between Terrain and Bulldoze) has four tabs:

| Tab | What you can do |
|---|---|
| **Water** | **Dig pond**: drag a rectangle of 3 to 11 tiles (or click for the default size, <kbd>[</kbd> <kbd>]</kbd> change it). **Fill in** turns a pond you dug back into ground. **Dig river**, **Place spring** and **Fill in river** (see *Rivers and springs* below). The **Springs** button shows or hides the spring markers. |
| **Terrain** | Raise, lower, flatten and smooth, the same brush as the Terrain drawer. |
| **Nature** | Plant and clear trees, paint **boulders** and remove them (natural ones too). |
| **Decor** | Bench, lamp post, flower bed, hedge, picket fence, stone wall and fountain, plus an eraser. Oriented pieces follow your drag direction; <kbd>R</kbd> turns them. |


- **Unlock**: in Career, digging ponds unlocks at **resort level 2** (*Local favourite*). Everything else in the drawer is available from the start, and Sandbox has it all.
- **Ponds** need nearly level ground, at least two tiles from other water, buildings and pistes (three from lifts). They cost about **$70 per water tile plus earthworks** (a 5×5 pond is roughly $1,500 to $3,000); filling in costs $35 per tile. A pond freezes over in winter like a natural lake and counts as a lake for a Beach or Boat Rental. Digging works in every season.
- **Boulders** cost $25 each (removal $12). **Decor** costs $25 to $80 a piece (bench $60, lamp $80, flower bed $40, hedge $30, fence $25, wall $45) and the **fountain $600**; none has upkeep and the eraser is free. Decor needs dry, fairly level ground without trees or rocks, and occupies its tile.
- Undo and redo (<kbd>Ctrl</kbd>+<kbd>Z</kbd>) cover the whole drawer: one drag is one step. Its keys are listed in [Shortcuts](page:shortcuts).

### Rivers and springs

{{fig:ui-river-tool}}

A river needs a **source**. Every map has one to three **natural springs**, drawn as cyan rings while the Water tab is open (they cost nothing and do not change the land until you dig). Pick **Dig river** (<kbd>7</kbd>), press on a spring, a spot beside a lake (an outlet) or a spot beside a stream (a branch), drag towards a lake, a stream or the map edge and release. You do not have to draw the route: the game finds the cheapest one along the fall line and the ghost shows it, how deep it cuts (blue = no cutting, orange = six half-steps), its length, the drop and the price. If it cannot be done the tip says why (*A river must end in a lake, a stream or at the map edge*, *Too deep to dig (max 6 per tile)*, *Water can't flow uphill here*, *Blocked by a building, lift, rail, path or other water*).

- **A river is one tile wide**, cut at most six half-steps deep per tile, and costs about $30 a tile plus the earthworks. One dig is one undo step.
- **Place spring** ($250, also a card in the Terrain drawer) makes a source on dry, free ground that rises on at least two sides (<kbd>8</kbd>). **Fill in river** (<kbd>9</kbd>) puts the ground back; it is refused while another river flows into this one or while a bridge crosses it (*remove the bridge first*).
- **Unlock**: in Career, *Dig river* and *Place spring* come at **resort level 2**, like ponds. Sandbox has them from the start.
- On a phone or tablet the second tap on the end (or **Place** in the touch bar) confirms.

{{fig:river-rapids}}

**How a river flows.** Every stream and dug river has a **discharge** (springs, lake outlets and tributaries add up) that rises with the **snowmelt** in spring (April to May) and sinks in late summer. Together with the drop per tile that makes each tile **calm**, **brisk** or **rapids**: rapids show white water and a few capped splashes, calm reaches are smooth. Rivers are a small plus for the wildlife-habitat part of your sustainability score (up to +2 points).


**Winter ice.** A dug river freezes over after three days below -2 °C (it stops flowing, and water tours close with *Closed: the river is frozen*) and thaws again after two days above +1 °C. Natural streams, ponds and lakes keep their usual winter look. Pistes cannot be painted over a river, frozen or not, and nobody walks on the ice.

A **Rafting Base** or **Canyoning Base** beside a dug river turns it into an attraction (see [Summer](page:summer)).

Rivers are real water: buildings cannot stand on them, and every path kind bridges them by itself (see [Rails, crossings & bridges](page:rails-bridges)).

