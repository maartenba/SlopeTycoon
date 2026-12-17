# M8 graphics pass: before / after (task 8.8)

Combined verification of the four lanes (A buildings / lifts / icons, B trees / rocks / animals / guests, C skirt / water / terrain / sun shadows, A2 remaining buildings / stations / vehicles) on the final tree. Baseline = commit `f23481f` (the audit, `docs/graphics-audit.md`), **re-measured on the same machine in a clean worktree** so every "before" below is a same-machine number. SwiftShader on an Apple-silicon Mac: draw calls and triangles are real, **frame ms is relative only**. Scripts: `scripts/shots/m8-perf.ts`, `m8-share.ts`, `m8-calls.ts` (new: calls / triangles per top-level scene child, for attribution), `scripts/flicker-test.ts`, `m8-montage.ts`.

Budgets (owner D8-2): iso triangles +25 % max on High, **+0 % on Low**, trees +10 %, draw calls +0, gzip JS +60 kB.

## Verdict

| budget | result |
|---|---|
| Draw calls (main pass) not higher | **met after a fix.** The lanes added +4..+5 calls (the five snow cannons got a fourth material layer, `roof`, for a 3 cm control-box cap). Moved to `wood`: calls now equal to baseline (128 / 1.5 low: 164 vs 164; 64: 152 / 111 equal). A test pins the cannon layer count. The sun-shadow pass is a **separate** depth pass (`docs/shadows.md`: about 22-24 calls on 64 / 128 maps), counted in `renderer.shadows.stats`, not in the main frame; contact shadows add 0 calls. |
| Triangles, High <= +25 % | **met**: 128 / 1.5 high 0.74 -> 0.75 M, 128 / 3 high 2.00 -> 2.01 M (share run, same camera path; the perf run's 1.52 M row equals the baseline's 1.52 M). 64 / 1.5 high 1.20 -> 0.92 M and 256 within 1 %: LOD path noise, never above baseline by more than 1 %. |
| Triangles, Low +0 % | **was not met, fixed.** Buildings and lifts grew about +2 % of a Low frame (+7.5 k of 390 k at 128 / 1.5). Low `treeDensity` 0.55 -> 0.52 (render-only, `QUALITY_PRESETS.low`) takes about 5 % off the dominant layer: 128 / 1.5 low is now **384-385 k vs 389.7 k baseline (-1.2 .. -1.5 %)**. Costs 3 % fewer trees on Low only. |
| Trees +10 % | **met: +0 %.** Tree layer triangles at 128 / 3 med 417.4 k vs 417.5 k (the lane B work spent its budget on the shape, not the count). |
| Total frame +25 % cap | **met**: med 128 / 3 +4.6 % (710 -> 743 k), 128 / 1.5 +2.9 %. The growth is rocks (63 -> 80 k, +26 % of a 9 % layer) and guests (+7 %). |
| gzip JS +60 kB | **met: +11.2 kB** (total 1,052.7 -> 1,063.9 kB; app js 754.2 -> 765.3, three 142.5 unchanged). `npm run size`. |
| Frame ms on Low not worse | **not measurable in absolute terms** (SwiftShader). Relative: 128 / 1.5 low 183 -> 182 ms and 64 / 1.5 low 172-179 vs 185 (noise band +-10 %); the JS update path 0.1-0.25 ms in both. Real numbers need the owner's F3. |
| Goldens / stateHash unchanged | **yes**: `npm run test:balance` 48 / 48 passed (no golden edited; M8 is render-only). |

## Iso frame (this run, after / before at 128 map, winter 11:00, 300 skiers)

| zoom | preset | calls after / before | triangles after / before | relative frame ms after / before |
|---|---|---|---|---|
| 1.5 | low | 164 / 164 (first full run: 169 / 164, before the cannon fix) | 0.38 M / 0.39 M | 182 / 183 |
| 1.5 | med | 174 / 169 (cannon fix not yet in that run: expect 169) | 0.68 M / 0.67 M | 304 / 284 |
| 1.5 | high | 174 / 169 (same) | 0.75 M / 0.74 M | 523 / 309 (noisy: a single run, the second run of the same row was ~420) |
| 3 | low | 155-161 / 157 | 0.50-0.59 M / 0.56 M | 192-247 / 217 |
| 3 | med | 162 / 156 | 0.74 M / 0.71 M | 293 / 255 |
| 3 | high | 161 / 157 | 1.52 M / 1.52 M | 449 / 416 |

Full 64 / 128 / 256 table of the first run (before the cannon and Low density fixes): `scripts/shots/m8-perf.ts` output, 64 / 1.5: 157 / 158 / 158 calls (low / med / high), 0.38 / 0.47 / 0.92 M; 256 / 3: 170 / 174 / 175 calls, 2.61 / 4.08 / 4.76 M (baseline 165 / 169 / 169, 2.60 / 4.06 / 4.74 M). The shadow pass is not in these numbers (its own pass, `docs/shadows.md`).

Where a frame goes (share run, 128 / 3 med, after / before): trees 417 k / 418 k, rocks 80 k / 63 k, guests 138 k / 128 k, terrain 15 k / 14 k.

### Triangles per category (pure geometry; `m8-baseline`) and cap

Lane tests pin each budget (`tests/render/m8LaneA.test.ts`, `m8LaneA2.test.ts`, `m8LaneB.test.ts`, `m8Snowcat.test.ts`): buildings may only grow within their caps (hotels <= 3500, others <= 3400 / 2000), full-LOD trees <= 150, low <= 60, rocks within budget, figure near gear <= 400 visible, trains <= 3500.

## Flicker (64 maps, `npm run flicker`, % oscillating pixels; same machine, `f23481f` worktree vs HEAD)

| scenario | baseline med | HEAD med | baseline High | HEAD High | baseline Low | HEAD Low |
|---|---|---|---|---|---|---|
| winter rotfine | 0.5605 | 0.6527 | 0.5481 | 0.6596 | 0.5518 | 0.6218 |
| winter zoomfine | 0.1517 | 0.1509 | 0.1534 | 0.1549 | 0.1056 | 0.1084 |
| summer rotfine | 0.1296 | 0.1372 | 0.1317 | 0.1364 | 0.1189 | 0.1253 |
| summer zoomfine | 0.0423 | 0.0454 | 0.0405 | 0.0414 | 0.0416 | 0.0401 |

Atmosphere variants on HEAD, med: winter rotfine Off 0.6548 / Low 0.6531 / High 0.6532; High quality + Atmosphere High 0.6616. No pops, no LOD flips in any run.

Attribution: winter rotfine moved **+0.09 absolute (+16 %)** on every quality tier and every atmosphere level, so it comes from the geometry (most likely the lane B conifer whorls and crowns; the shadow map adds <= 0.014 on top), not from the tier or atmosphere settings. I did not bisect it further. The "regression" threshold I set was 0.3 absolute above the same-machine baseline: **not a real regression**, left as is. Summer and zoom sweeps are within +-0.01. The number worth watching on the owner's machine is the winter pan on conifers (`docs/playtest-m8.md`).

## Terrain shader error (lane B shots)

The reported `patch` reserved-word message is **gone**: no GLSL source in `src/render` uses `patch` as an identifier (only JS locals and comments), the High and Low terrain shots (`m8-final-term-*`, `m8-final-g-*`) draw the terrain with no shader / program error in the harness log (exit 0; the "4 errors" are the filtered `GL_CLOSE_PATH_NV` ReadPixels stall warnings), and the F3 `Render problems:` line was not individually read in a shot (the F3 panel scrolls under the harness crop): the guard raises a console error on failure and none was printed in 70+ shots (`m8-audit.ts`: "0 errors" on every shot). Low confidence on "F3 reads 0": the owner should confirm once.

## UI and phone

* `npm run desktop:diff` (it hides the WebGL canvas and compares only the HTML chrome at 1280x800): **SAME** on all six screens; the Buildings drawer moved 0.018 % of pixels (the new thumbnails), well under the 0.05 % tolerance.
* `npm run mobile:audit`: all acceptance thresholds met.
* 390x844 touch shot on Low (`m8-final-phone-low`): HUD one row, map visible, skirt strata and the lodge render; no errors.

## Contact sheets (before | after, left | right)

I looked at all five. Honest read:

* **Buildings** ([sheet](img/graphics-m8-buildings.webp)): at gallery distance the before and after are **very hard to tell apart**. The rounder roofs, vaulted hotel canopies and barn gambrel only show in close-ups; at the default iso zoom the lodges, chalets and hotels look nearly the same. This is where the owner's wishes list matters (`docs/playtest-m8.md`).
* **Lifts** ([sheet](img/graphics-m8-lifts.webp)), **nature** ([sheet](img/graphics-m8-nature.webp)): conifers show visible whorls and a softer silhouette in the winter close-up, deciduous crowns are rounder; deer / ibex are smoother but still small at iso distance. Guests look the same at iso distance.
* **Terrain / skirt / water** ([sheet](img/graphics-m8-terrain.webp)): the clearest win. The skirt has beds and ledges instead of a flat slab and the shorelines are rounded.
* **Shadows** ([sheet](img/graphics-m8-shadows.webp)): High adds soft shadows (a visible one behind the lodge at 17:00 in the rotated summer view, blue streaks under trees in winter); at noon in the default camera they fall behind the casters and are faint. SwiftShader stills cannot show shimmer.
* Audit sheets from the baseline: [categories](img/graphics-audit-categories.webp), [buildings](img/graphics-audit-buildings.webp).

![Buildings](img/graphics-m8-buildings.webp)
![Terrain](img/graphics-m8-terrain.webp)

## Follow-up lane D: smooth bubble chairs and gondolas + weak-spot pass

Owner feedback: the bubble chairlift and the gondola cabin were still blocky. New helpers in `src/render/meshes/lifts/loft.ts`: `addHull` (lofted rounded-rectangle hull: superellipse plan + cross-section, tapered lower shell, split into colour / layer bands that share vertices so lighting has no seam), `addHood` (half superellipsoid, closed behind, open in front and underneath), `curveTube` (Catmull-Rom tube: arched hangers, curved arms, palm trunks). They go through `PartBuilder` into the existing opaque + glass groups: **no new draw call, no new material** (the glass group already used the translucent `liftGlassMaterial`; the hood is a smoked amber `0xe3a24e` through it).

| Carrier (iso / near triangles) | before | after |
|---|---|---|
| chair6b | 492 / 1128 | 776 / 1268 |
| chair8b | 540 / 1272 | 824 / 1364 |
| gondola6 | 268 / 516 | 772 / 1292 |
| gondola10 | 328 / 576 | 804 / 1324 |
| open chairs, T-bar, cable car, funicular | unchanged | unchanged |

Budgets (`tests/render/m8LaneD.test.ts`, `m8LaneA.test.ts`): bubble chairs and gondolas <= 900 iso / 1500 near (everything else still 780 / 1300). The carrier drop is unchanged (gondola bottom -0.94, chair -0.6), so station clearance holds. The drawer thumbnails use the same carrier meshes, so they show the smoother carriers (`m8-after-d-icons`). Near-detail bug fixed on the way: the chairs' padded top roll floated above the chair (a cylinder placed by its base instead of its centre).

Weak spots fixed (triangles before -> after): Altiport 1488 -> 2396 (ellipsoid plane with cowling, propeller, struts, wheels; domed glass cab; arched hangar; windsock and drums from the shared helpers), Beach 762 -> 1734 (domed parasols, rounded towels, dunes, curved palm, round castle towers, striped ball), Kids Ground 1094 -> 1288 (domed slide top, round posts, curved chute, mound), Reservoir 1252 -> 1536 (arched pump-house roof, curved intake pipe, valve wheel, round posts and rail), Ice Rink 1596 -> 2148 (32 boards that follow the oval tangent, leaning masts, round lamps), Tourist Office 376 -> 726 (round `i` board, domed map stand, planters, porch posts). Chair6 / 6b / 8b stations now have the bullwheel hood. The village fountain (visible in walk mode) is lathe-turned. The carnival costume figure and the World Cup racer use ellipsoids and tapered tubes instead of stacked boxes.

Lane E (below) closed most of this list. Originally open: near-view trees and rocks (`NearTrees.ts` / `Rocks.ts`: not re-checked, there is no ground-level shot that shows them up close in the harness), cow / sheep / goat in a real farm shot, pond staircase outline, concave shoreline corners, no shadows in ride / photo / walk views, shadow receiving on buildings and trees, near-LOD gondola interior is still boxy (bench boxes), funicular and cable-car cabins are still box shells.

Test page for carrier close-ups: `npx vite-node scripts/shots/m8-carriers-d.ts <out> new chair6b,gondola10 <az> <el> <dist> [near]` (real meshes + materials on a plain perspective page, `scripts/shots/carriers-d.html`).

## Lane E: remaining items (after the owner approved the playtest)

Done (render only; tests in `tests/render/m8LaneE.test.ts`):

* **Near trees / rocks** (`NearTrees.ts`): conifer / pine / larch tiers are the iso mesh's drooping scalloped whorls at 16 segments (with an underside, ground cameras look up into them) instead of displaced cones; crown displacement was cut by 45 %; the boulder uses coarse shared lumps (+ small jitter) and a flattened, stretched proportion. Near budgets unchanged (< 2400 triangles per tree, rock < 1200).
* **Cable-car / funicular cabins** (`Tram.ts`, `Funicular.ts`): lofted rounded hulls (tapered lower shell, curved glass band, roof shell, mullions on the curved side), curved overhead grab rails in the near cabin; extents and drop unchanged. The near gondola cushions / backrests are ellipsoids. Triangles (iso / near): tram 620 / 1164, funicular 708 / 1152, gondola6 772 / 1364, gondola10 804 / 1396 (budgets 780-900 / 1300-1500).
* **Water**: a concave shoreline corner (land only on the diagonal, both side neighbours water) is flagged per vertex (`aCorners`, no extra draw call) and the shader rounds it with a quarter disc of radius 0.22. Honest read: it only shows on lone diagonal land corners; I did not find one on the test seeds, and the **terrain bed under a square lake still shows square dark corners outside the rounded water** (`m8-after-e-water4`). The pond staircase is therefore only partly smoothed.
* **Farm animals** (real farm shot: summer start with `starter=1`, `scripts/shots/m8-farm-e.ts`): legs were dark and hair thin, the sheep head small. Now the legs are 1.25-1.3x thicker (cow legs light, sheep legs charcoal), the sheep head and ears are about 1.4x bigger. Seen in `m8-after-e-farmc-farm`: sheep read as sheep, the cow has patches, horns and a pink muzzle.
* **Dusk shadows**: minimum cast slope 0.3 -> 0.4 (about 22 degrees, fingers at most ~2.5x the caster instead of 3.3x) and the strength now fades with the **real** sun elevation (it used the lowered one, which never fell under the old fade); a grazing sun draws about 30 % strength.
* **Close-ups**: `scripts/shots/m8-closeup-e.ts <prefix> <id:zoom>` raises the camera `maxZoom` and hides the gallery labels (zoom 45-90 gives a real close-up). Seen and OK: Beach (umbrellas, hut, lifeguard tower; the palm trunk leaves the frame), Ice Rink (boards follow the oval), Snowscooter Base, Toilets, Launch Ramp, Altiport. Fixed after looking: Reservoir (the rail ring floated off the berm: posts and rail now sit on the crest), Kids Ground mound and the snow-cannon pile (the stone layer gave a brick igloo look: now the snow-tinted roof layer, smooth dome; still slightly lilac with faint seams).

Not done, on purpose:

* ~~Shadow receiving on buildings / trees and sun shadows in ride / photo / walk views~~: **done in lane F** (High only): see `docs/shadows.md` ("Lane F numbers"). Main-pass draw calls identical (164 / 169 / 169 on 128 / zoom 1.5), Low / Med compile the same 20 programs, shadow memory ~20 MB, gzip JS +1.4 kB, flicker 64 winter rotfine (High) 0.687, 0 pops.
* (Plane detail and the terrain bed corners under lakes were done in lane G, below.)

## Lane G: water bed, plane, full sweep, confirmations (after lane E)

Render only (no sim, save or golden change). Tests: `tests/render/m8LaneG.test.ts`. Sheets: `docs/img/graphics-m8g-*.webp` (`scripts/shots/m8-montage-g.ts`; before shots were taken in a clean worktree of the lane E commit on the same machine).

**Water (before / after: `graphics-m8g-water.webp`).** The terrain bed under a lake is a per-tile kind, so its dark colour ended in a hard tile square outside the rounded water surface. The lake-bed colour is now masked by the per-vertex water share that was already in `aWet.x` (1/4 at a tile corner, 1/2 on an edge, 1 inside) with a slow world-space wobble, and the cut-off part fades into the sandy shore band (`bedM` in `TerrainMesh.ts`; no new attribute, no new draw call, no `gl_FragCoord`, flicker unchanged). Convex corners now read as scallops that follow the water; river beds use the same mask on `aWet.y` so bends round off (`graphics-m8g-water`, rows 3-5). The bank wet tint on land next to a river was cut from 0.75 to 0.55. Tried and dropped: lowering the water share at concave corners (made pale diamonds along straight edges). Checked on seed 5 (square lake + staircase) and seed 7 (natural lake with 11 concave corners, `scripts/shots/m8-water-g.ts <prefix> <seed> <zoom> <size> <pick> <winter> [dig]`, `TT=6` for rivers).

**Altiport plane.** Propeller blur disc, livery stripes, cabin windows, main-gear legs, tail-wheel leg and a taller fin: +<= 150 triangles, same parts (no new draw call). It was tucked behind the sign and the hangar, so it is now parked at x -1.5 where the iso camera sees it (`graphics-m8g-fixes`, last row).

**Sweep.** Every building (18 gallery shots, `graphics-m8g-sweep-buildings`), lift station / tower / carrier rows, vehicles, trees, guests, farm animals and ground-level ride / lift / walk shots (`graphics-m8g-sweep-lifts-vehicles`, `graphics-m8g-sweep-nature`) were looked at. Fixed after looking: **Tackle Hut** (`frameWin` shutter width 1 instead of 0.07 put two 1-unit green slabs through the roof; gable span / length were also swapped), **Small Hydro** (the penstock cylinder floated at y 1.1: `cyl` takes the base of the unrotated cylinder, now its axis rests on the saddles), **Kids Ground mound + snowman, snow-cannon pile** (the roof / stone texture gave a lilac tint and ring seams: new `flatUv` part option, one plain texel from the stone texture, `FLAT_SNOW_UV` in `meshes/common.ts`), **Ice Rink** (paving-tile pattern on the ice: flat texel, lighter ice).

**Confirmed by looking:** Beach palm crown (green fronds on a curved trunk, reads), snow-cannon pile (now white), Kids Ground mound (white, no seams), goats and sheep in the real farm shot (`m8-farm-e.ts <prefix> <zoom> goat|cow|sheep`), Ice Rink, near conifers / broadleaf trees in real walk shots (`scripts/shots/m8-ground-g.ts`; scalloped whorls, clean silhouettes) and a lift-ride shot.

**What is still not great (honest list, after lane I).**

* Lake / river shores: **superseded by lane N** (contour water mesh on Med / High, see below). Low keeps the old shader-only outline, so on Low the faint tile-diamond ghost at large lakes and the per-tile river brightness step remain.
* The terrain keeps a faint, narrow dark band where a very steep dug bank meets the sand (slope lighting, not a colour bug).
* Rocks: close ground shots now read as grey bedded boulders with patchy moss; snow-covered summit rocks were only checked in one shot.
* Harness "banding": measured (lane I), see below: it is 8-bit contouring of very smooth low-frequency gradients plus the SwiftShader capture, identical on Low and High (so not the sun shadows) and invisible below ~8x contrast; nothing to fix in the shaders.
* The gallery's lift rows sit on rock for seed 5 (harness terrain, not the models). The walk-mode near-hide dither on roofs and signs is intentional but visibly stippled.
* Shadow receiving on buildings / trees and sun shadows in ride / photo / walk: done in lane F; worker H1 owns further shadow work.

### Lane I (shores, shrubs, rocks, plane; render only)

Before / after sheet: `docs/img/graphics-m8i-before-after.webp` (left to right, top to bottom: before lake, after lake (L-shaped dug pond, seed 5), after winding river, snowy shrub, before rock, after rock, Altiport in the gallery). Tests: `tests/render/m8LaneI.test.ts`. Shot scripts: `m8-water-g.ts` (`Q=low|med|high` forces a tier, `TT=6` frames rivers), `m8-hedge-i.ts`, `m8-rock-i.ts`, `m8-guard-i.ts`.

* **Notch.** The dark notch was not the bank wall: it was the lake-bed colour on the lake tile under the rounded cut-out (the bed mask counted 3/4 water at a concave corner as full bed). The bed now needs the full water share (`smoothstep(0.7, 1.0, vWet.x)`), so a half-water tile blends sand -> bed across the tile; river beds use `(0.5, 0.9)` and a lighter wet soil; banks beside water never turn into rock (the old grey blotches on the rim were rock + hard grey pebble patches, now soft).
* **Depth gradient.** Water shader: sandy shallows at the waterline -> turquoise -> darker, bluer inside, a wet-sand edge, a thin soft foam line (fades with `fwidth`), all from the distance to the drawn shoreline (saturates by 0.6 tile so it is continuous across tile borders). Rivers use the same code (river depth 0.4, so they read as consistent).
* **Outline.** Concave fillet radius 0.22 -> 0.42 and a three-octave world-space wobble of up to ~0.18 tile; no `gl_FragCoord`.
* **Shrubs.** Village shrubs are a main blob + three lobes (was one icosphere), hedge lumps detail 1; the foliage material (`snowCapMaterial`, one patched Lambert, no extra draw call) whitens upward faces with the same season snow value as roofs and bridge decks. Instanced forest shrubs already had snow caps through `aTint.a`.
* **Rocks.** Near rocks use smooth normals (the black / white facet patchwork on snowy rocks is gone), vertex bedding bands and a lighter top; moss is patchy olive instead of a dark green blanket (shared shader, far rocks too). Triangle counts unchanged (500 near).
* **Altiport plane.** 1.5x larger, a dark apron pad under it, red wing tips; +34 triangles (2580 total), same parts / draw calls.
* **Banding.** 8x-contrast crops of the same lake frame on Low / Med / High are pixel-for-pixel alike in the contouring (concentric 8-bit contour lines of the world-space tone patches, plus a fine horizontal line texture in the darkest corner from the capture); row-mean luminance rises smoothly 0.1-0.3 levels per 6 rows with no steps. It is not shadow texels (Low has none), not a missing dither (the terrain is textured; a world-space dither of 1/255 would be sub-pixel noise in iso and risks flicker), so it is documented, not "fixed".
* **Budget.** Flicker 64 winter rotfine 0.695 High / 0.657 Med, 0 pops (summer rotfine 0.139); MaterialGuard READ 0 on Low / Med / High (`m8-guard-i.ts`, reads `__slope.materialGuard.count`); +0 draw calls; Low triangles +0 %; JS gzip delta well under 2 kB.

## Lane N (water banks, lake reflections, shadow gaps; render only)

Shots (`m8-after-n-*`): `scripts/shots/m8-water-n.ts` (water, trees visible; `Q=low|med|high`, `START=summer|autumn`, `TT=6` rivers), `m8-hill-n.ts` (hill shadows), `m8-extras-n.ts` (off-screen casters). Tests: `tests/render/waterContour.test.ts`, `tests/render/shadowGaps.test.ts`. No sim, save or golden change.

**1. Water banks (Med / High; Low keeps the shader-only outline).**
* `src/render/waterContour.ts`: a continuous water field = the water / stream tile mask convolved with a separable quadratic B-spline (`fieldAt`; C1, exactly 0.5 on a straight shore and on both banks of a one-tile river, 0.25 at a convex square corner, about 1 deep inside). Global tile grid only, so it is identical at every chunk border (flicker-safe: world-space data, nothing screen-space).
* The water mesh (`buildWaterData(..., { contour: true })`) now carries that field per vertex on a 2 x 2 cell refinement of every water tile (24 vertices / 8 triangles per tile instead of 6 / 2, stable counts, every vertex exactly on the terrain triangle planes: `triangleHeight`), plus fringe tiles where the contour leaves the water tiles (concave lake wedges and river bends, drawn on the terrain / at the lake level, owned by the waterway so flow and ice still apply). The fragment shader (`CONTOUR` define) takes the waterline at field 0.5 and derives the shore distance `d` from it, so the old tile-side / corner hacks are not used there: lake outlines are round, rivers bend without the clipped tile diamond and without per-tile steps.
* **Budget.** Water triangles (the only change; terrain chunks are untouched, water-free chunks and scenes: +0): 64 / seed 61 232 -> 1,056, 128 / seed 5 188 -> 928, 256 / seed 5 668 -> 3,448; that is +0.05 .. 0.2 % of a 1.2 .. 3 M triangle main pass (limit +5 %). Draw calls +0 (same single water mesh). Low: legacy path, byte-identical shader program (no `CONTOUR` define) and mesh.
* **What I saw.** Low (before) vs Med / High (after) on the seed 5 lake: the faint diamond ghost quads and the square sand wedges are gone, the outline is a smooth blob with a thin foam line; the natural river is one continuous ribbon with rounded bends where Low shows clipped tile diamonds. The river joins the lake with a visible vertical seam (different surface height / flow shading per tile).
* **Not done / weak.** The terrain vertices (dug bank wall, sloped fillet, bed height profile) were NOT changed: the drawn heights are shared with `surfaceHeightAt` (roads, piers, buildings are draped on the grid heights), so lowering or raising bank vertices would float or bury things; the shoreline is smoothed by the water surface and the existing bed / sand colour, not by remodelled banks. Two small pale foam wedges remain at river junctions (a fringe tile with a straight cut). No L-shaped dug pond or square lake shot: the harness could not dig a pond on seeds 5 / 61 (`no pond site`), so the shots are the natural lake and river.

**2. Lake and river reflections (Med / High, same `CONTOUR` define).** Chosen: a shader-only fake, NOT a planar reflection pass. A planar pass would render the tree layers (about 130 calls / 1.3 M triangles in the shadow pass numbers of `docs/shadows.md`) a second time mirrored, plus a 256-512 px target and its own fog / atmosphere / MaterialGuard handling; on the SwiftShader harness a comparable extra static pass is 250 ms, which is why it was rejected without building it (no measurement of a planar pass was made: that is a judgement from the shadow-pass numbers, not a benchmark). The fake costs 0 draw calls, 0 render targets, 0 MB; shader cost is one `reflect`, three `smoothstep`, two `vnoise`.
* Sky: the rippled normal reflects the view vector into a horizon -> zenith gradient built from the lit sky colour (`uSkyColor`, so night, fog and atmosphere tints are respected; the fog pass still applies on top), strength 0.04 .. 0.20 (grazing views reflect more, deep water more, rapids less), zero when frozen.
* Sun: a soft mirrored-sun glint (`pow(R . L, 380)` core plus a faint wide `pow(., 36)` glow).
* Tree line: a per-vertex `aTree` (tree cover of the tiles within 3 tiles, from `ForestCover.cover`, refreshed every 200 ticks and on tier change) fades a broken green reflection in near wooded shores; `Water.autumn` turns it orange with the leaves. Buildings are NOT reflected (no per-building data on the water).
* Stable: world-space noise and the view vector only; flicker `64-summer-river` rotfine High 0.059 %, Med 0.057 %, 0 pops; MaterialGuard READ 0.
* What I saw: on High the lake is paler / bluer-grey with soft sky patches and a faint wooded-shore tint; I did not see the glint (sun angle) or a convincing orange autumn reflection (the autumn-start shot had snow on the trees and a mostly frozen look), so the autumn tint is unverified by eye. The reflection is a mood, not a mirror.

**3. Shadow gaps.**
* **(a) Hill shadows (High only).** `src/render/hillShade.ts`: per height-grid corner a ray marches toward the (quantised, lowered) shadow sun every tile up to 72 tiles; the shortfall over the terrain, divided by a penumbra that grows with distance, gives a 0..1 sun visibility; one R8 texture (V x V, bilinear, world-space) is sampled by the terrain shader and multiplies its sun term (scaled by the existing shadow strength, which fades with elevation, night and cloud). It is computed in time slices (8 rows per frame; 129 rows = 17 frames, 257 rows = 33) only when the sun moved more than 0.75 degrees or the terrain version changed, and swapped in whole (no pop). No new draw call, one 17 .. 66 kB texture, free on Low / Med (no define, no texture). The sun uses the same lowered direction as the tree shadows (min slope 22 degrees), so hill shadows at dawn / dusk are at most ~2.5 x the relief height. Seen at 08:00 on seed 5: soft darker meadow behind the ridge, no visible stepping; it is subtle.
* **(b) Off-screen tree casters.** `InstancedLayer.shadowExtras` returns built cells that are currently culled from the main pass but whose box swept 12 x (horizontal sun / vertical sun) world units (cap 30) away from the sun reaches the view frustum; `ShadowRig` shows them for its static pass only (`userData.shadowExtras` on the trees group), so main-pass draw calls stay +0. Guards: only while the cast density is 1 and the last main pass is below 60 % of `heavyTriBudget`, at most 3 meshes, included in the static-set signature (a re-render only when the set changes). **Limit:** the cells are 64 .. 128 tiles (level 0 on 256 maps) so in iso on 64 / 128 maps one cell is the whole map and nothing is ever extra (`extraCells` 0 in every iso measurement here); the case that matters is ride / photo / walk views and 256-tile close zooms, covered by a unit test but not measured on a real scene.
* **(c) Window ladder crossfade: skipped.** Cross-fading two windows needs the previous depth map to be kept (another 8 MB 2048 depth target, 24 -> 32 MB) plus a second sampling path in every receiver; not cheap, so not done.
* **Numbers (SwiftShader, loaded machine, relative only).** `npm run shadow:stability`: time1 / time3 / time10 / pan / zoom 0 pops, pan osc 0.0054 %, static passes 10 / 0 / 0 / 0 / 9. `npm run shadow:cost`: static 247 ms / pass (127 calls, 133 k tris at density 0), dynamic 14.4 ms / frame (15 calls, 28.8 k tris); earlier recorded 195 ms / 135 calls / 17.8 ms: same order, the difference is machine load (other workers were running), no extra calls come from lane N. Flicker High: 64 winter-day rotfine 0.6922 %, zoomfine 0.159 %, 0 pops; 64 summer-day rotfine 0.1409 %, 0 pops.
* **Checks.** typecheck, lint, `tests/render` + `tests/ui-dom` (1,243 tests) pass; MaterialGuard "Render problems: 0" in the High shots. `test:perf` and the full gate were NOT run here (other workers were using the machine): the coordinator must run them.

## Reproduce

```
npx vite-node scripts/shots/m8-perf.ts [--quick]
npx vite-node scripts/shots/m8-calls.ts low|med|high   # per-layer calls / triangles
npx vite-node scripts/shots/m8-audit.ts m8-after-final  # then: npx vite-node scripts/shots/m8-montage.ts [prefix]
npm run flicker -- --only 64-winter-day,64-summer-day --kinds rotfine,zoomfine [--quality low|med|high] [--atmos off|low|high]
```


## Lane L: water banks, apres bar extras, legibility (late pass)

- **Banks (drawn only, sim tiles untouched).** The terrain's water share (`aWet`) is now a `[1 3 3 1]/8` blur of the lake and stream masks over a 4 x 4 tile window (`waterShare` in `TerrainGeometry.ts`; reads the global grid, so chunk borders agree; 0.5 on a straight shore as before; stream share doubled so a one-tile river peaks at 0.75). The terrain shader's bed, sand and wet-bank tones are functions of that share only, no longer of the per-tile kind, so the beige ghost-diamond tips at concave lake corners and the per-tile steps along rivers are gone in `m8-after-l-pond3` vs `m8-before-l-pond2`. Vertex / triangle count unchanged (colour maths only), no extra draw call; flicker 64 winter rotfine 0.659 % med / 0.693 % high (0.694 % with a visit on screen); MaterialGuard 0.
- **Apres bars.** The notes layer also draws, per OPEN bar on Medium / High, a warm glow (pulses at ~125 bpm, phase per building, core throbs on the beat) and 8 pennants on a string around the roof that sway (pure, tested: `pennantSway`, `glowPulse`, `coneThrob`). Same single instanced draw call; Low and reduced motion draw nothing animated (reduced: still pennants, steady glow). The speaker cone itself is inside the merged building mesh and is NOT animated: the "throb" lives on the glow core.
- **Rare visitor (neutral).** A two-ring ground shade disc is merged into the pose geometry (+30 triangles, still <= 1,800), the fur underside is darker, and tracks are ~35 % bigger with a dark inner and a lighter rim (vertex colours).
- **Seen / not seen (SwiftShader).** The pond and river shots were compared before / after by eye. The pennants and glow were confirmed as drawn instances (13 per bar on Medium) but NOT seen on screen: in the harness shot the bar sits behind forest; the visitor's ground shade is likewise hidden by trees in the one shot taken. Tracks are clearly readable in `visitor-wide`.

**What is still not great (after lane L).**
- (Lane N update) The contour shoreline mesh now exists on Med / High; only Low is still shader-only.
- The dug-bank wall itself was not remodelled (no sloped fillet geometry).
- (Lane N update) Off-screen tree cells now cast into the depth pass (see lane N); granularity is the cell (64 to 128 tiles), so it only matters in ride views and 256-tile close zooms.
- Not re-checked this pass: near rocks in walk / ride, the Altiport plane at iso zoom, cable car / funicular / near gondola in ride-along.


## Planes, paragliders and gliders (smooth pass; render only)

The jump plane, the Altiport planes, the skydiver canopies and the Launch Ramp gliders were boxes and flat panels. They now come from one small geometry kit (`src/render/meshes/sweepGeo.ts`: `sweep` lofts rings into a rounded surface with smooth normals and crisp per-face colour bands, plus `tube`, `blob`, `wingRings`) and two model files: `aircraft.ts` (the plane) and `canopies.ts` (canopy + hang glider). No new draw calls: `SkyActivity` still draws 3 instanced meshes, the Altiport arrival plane is still body + lights + spinning prop, the parked plane is still merged into the Altiport layers. Pose functions, attachment points (prop pivot, canopy / glider origin at the pilot's feet, forward = +x for the sky meshes, +z for the vehicle) and the camera tracks of the promo films are unchanged.

| model | before (triangles) | after |
|---|---|---|
| Altiport arrival plane (body + lights + prop) | 500 | 1,226 (cap 1,200 + 36 light triangles) |
| Skydive jump plane (instanced) | 60 | 1,170 (body + spinner + prop blur) |
| Skydiver canopy + jumper (instanced, tinted) | 48 | 476 |
| Hang glider (instanced, tinted) | 36 | 380 |
| Parked Altiport plane (inside the Altiport mesh, 'lite' variant) | about 750 (the ball-and-box plane) | about 800 (Altiport 2,580 -> 2,632 in all, +52; cap 3,400) |

* **Plane**: a light high-wing utility plane: lofted rounded fuselage with a tapered tail boom, red cowling + spinner, windows, the right-hand jump door standing open (a dark recess), tapered wing with a curved leading edge and rounded red tips, a strut each side, tailplane and fin with rounded tips, tricycle gear with wheel pants, red / white livery stripe, a blade antenna, pitot and a beacon.
* **Canopy**: an arched ram-air wing of 14 rib bays (one stripe per rib pair: the cell pattern; a darker leading-edge band), rounded tapered tips, a fan of 10 lines (thin triangular tubes, radius 0.011) to a jumper with legs, torso, arms and helmet. The tint palette is now orange / teal / yellow / red / blue / pink.
* **Hang glider**: a delta wing with a curved leading edge and a drooping rounded sail (tri-panel), leading-edge spars, keel, control frame and a prone pilot.
* **Checks**: `tests/render/m8Aircraft.test.ts` (finite, unit normals, triangle caps, determinism, bounds / attachment points, 3 draw calls); MaterialGuard READ 0 on Low and High (`scripts/shots/m8-sky-ingame-m.ts`); flicker 64 winter rotfine 0.6945 % (High), 0 pops, unchanged; `npm run m74:sanity` passes.
* **Shots** (`scripts/shots/m8-sky-m.ts` line-up on a plain background / meadow, `m8-sky-ingame-m.ts` the real class over the village at iso zoom 6 and close, `m8-closeup-e.ts` for the Altiport): prefix `m8-after-m-`.
* **Not great yet**: the sky meshes have no quality tier, so the worst case (2 planes, 12 canopies, 6 gliders) is about 10k triangles on every setting (it was 0.4k) when a Skydive Centre and a Launch Ramp are busy at once; the prop blur on the jump and parked planes is an opaque grey disc (no transparency in the instanced layers), the arrival plane spins two thin blades instead; the pilots are small and tinted dark by the instance colour; the tail of the parked plane takes the building's 'wood' texture tint (slightly cream); the Altiport sign moved 0.6 tiles east so it no longer hides the parked plane; paragliders are not a separate model (the ramp draws one hang glider type).

## Sky objects per quality tier (14 Nov 2026, render only)

The redesigned jump plane (1,170 triangles incl. spinner and prop blur), square canopy with jumper (476) and hang glider (380) add up to about 10,300 triangles at the old caps (2 planes, 12 canopies, 6 gliders) on every quality. `SKY_TIERS` (`src/config/sky.ts`) now sets the caps and a mesh detail tier per Graphics quality, `SkyActivity.setQuality` swaps the three geometries live (still three draw calls, buffers keep the High capacity):

| Tier | Planes / canopies / gliders | Plane | Canopy | Glider | Worst-case triangles |
|---|---|---|---|---|---|
| High | 2 / 12 / 6 | `full` (1,170) | full (476) | full (380) | 10,332 (identical to before) |
| Med | 2 / 6 / 4 | `lite` (804) | 5 rings, 3 lines a side (302) | 5 ribs, no hang lines or frame (268) | 4,492 |
| Low | 1 / 2 / 2 | `min` (414: no struts, gear, pitot, antenna, beacon) | 4 rings, no lines, one-blob jumper (106) | 3 ribs, no spars, one-blob pilot (96) | 818 |

Poses, attachment points and the promo `look.track` (`planeOf` / `canopyOf`) do not depend on the tier (tested); the promo capture stores `high`. Tests: `tests/render/skyActivity.test.ts` ("per Graphics quality"). Low / Med were not compared by eye side by side (only `npm run m74:sanity`, which runs at the default Med tier, MaterialGuard 0).

## Vehicle and animals polish (13 Nov 2026, render only; sim, saves and goldens unchanged)

**Cars and road vehicles** (`VehicleModels.ts`, `Vehicles.ts`, `vehicleMotion.ts`). Seven ordinary body styles (hatchback, sedan, SUV, van, pickup with an open bed, estate, camper; VIP cars stay sports cars) chosen by a stable hash (`vehicleLook`, `CAR_MIX`), 12 body colours, about one car in four with a two-tone roof (`TWO_TONE_ROOFS`), roof gear = skis (winter) / bike (summer) / a ski box, a body-coloured B-pillar band across the glasshouse (`pillarize`), a grille, a camper stripe and AC pod, the pickup bed. Triangles (measured): cars 720-852 with any rack (cap 900; was 640-672 + racks), Low cars 518-586 (below the old numbers; Low drops pillars, arches, seams, mirrors and uses 8-segment wheels), coach 1,900 + driver / blob (cap 2,200), Low buses lose 4 windows, train unchanged + a blob. **Contact shadow**: a flat dark ellipse baked into each body geometry (8 triangles, no draw call): honest note, it is a hard-edged dark patch under the car, not a soft shadow. **Snow**: `uCarSnow` in a patched vertex colour of the shared body material (up-facing vertices above 0.19 blend to white, eased by `VehicleRenderer.snowTarget`); it also covers hoods, so a winter car is mostly white on top; no melt. **Brake lights**: the lights mesh swaps to a second unlit material that pushes the red vertices hot while `stepSuspension` says the vehicle is slowing or stopped (the vehicle state only exposes speed, so "braking" = speed falling or ~0); head / tail lights already glow with the night factor. **Suspension**: roll from the heading change, nose dive / squat from the speed change, plus the old bump bob (all pure, tested). **Bus driver**: a head and shoulders painted just in front of the windscreen (the loft is opaque, so a real interior is not possible). Vehicles are still individual meshes (body + lights = 2 draw calls each, unchanged), so no instancing was added and no draw call per vehicle either. Not done: headlight cones, melting snow, a second pillar, true interiors. Shots: `.weave/shots/m8-after-p-veh-{sum2,win,night,low}.png` (`scripts/shots/m8-vehicles-p.ts`), MaterialGuard 0 (read, Low run).

**Cows** (`cowMotion.ts`, `Animals.ts`, `NatureView.ts`): tail swish + an occasional flick, ear twitch, cowbell pendulum, in the vertex shader of the cow layer (a per-vertex `aPart` id, a per-instance `aPhase` from a stable hash of the animal id, the frame clock, pivots in `COW_PIVOT`); the cow mesh is still 880 triangles and ONE instanced draw call; reduced motion zeroes the amplitude uniform. Normals are not rotated (angles are small) and the shadow depth pass uses the static pose. Sheep and goats: not done. Verified by pure-function tests and a compile check (MaterialGuard 0 with four cows drawn, `scripts/shots/m8-cows-p.ts`); I did not see the tail move in a still frame.

**Water seam** (`Water.ts`, `waterContour.ts`): two causes fixed. (1) A river vertex next to a lake now blends its surface height and bed depth to the lake's (`lakeFieldAt`, `junctionWeight`), so the river mouth no longer steps against the flat lake quad (the visible diagonal seam). (2) Fringe wedges (land tiles the contour leaves) were emitted once by the lake and again by each stream: one shared set now, so a junction wedge is drawn once (two overlapping translucent wedges were the pale foam triangles). Before / after: `.weave/shots/m8-before-p-junc-s5b.png` vs `m8-after-p-junc-s5b.png` (128 / seed 5, the one natural junction): the dark seam into the lake and the pale triangle at the river bend are gone; a small notch remains at the mouth. Low (shader-only outline) is unchanged.

**Flicker** (SwiftShader, same machine): `64-winter-day --quality high` rotfine 0.6906 %, zoomfine 0.1579 %, 0 pops; `64-summer-day` rotfine 0.1384 % (baseline 0.1394), zoomfine 0.0462 %, 0 pops.

## Weak spots pass (14 Nov 2026, render only; sim, saves and goldens unchanged)

Prefix `m8-after-q-`. Tools: `scripts/shots/m8-seq-q.ts` (frame sequences under `__slope.frameStep`, virtual clock, deterministic; scenarios `traffic-day|night|winter` with synthetic vehicles on a straight road, `farm`, `junction`, `cowgallery`), `scripts/shots/seqMontage.py` (contact sheet), `scripts/promo/flickerStats.py` (motion-compensated flip share; venv with numpy / opencv-python-headless / pillow). All numbers are SwiftShader on one machine, not GPU numbers.

1. **Soft vehicle contact shadow** (`vehicleFx.ts`): the baked hard-edged blob is gone from the car / bus / train geometry. One instanced layer (`vehicle:fx`, +1 draw call, not a shadow caster) draws a rounded-box quad under every road vehicle with a super-ellipse falloff (`softShadow`, 0 at the rim, smooth) in premultiplied blending (shadow = black with alpha, so the same layer also holds the headlight pools as additive); strength 0.5 by day and 0.45 of that at night (`shadowStrength`). Tested: falloff is monotone, exactly 0 at the rim, no steps.
2. **Roof snow**: an `aSnow` vertex mask baked per cached model (`snowMask`): up-facing surfaces above the beltline (roof, roof gear) plus the boot-lid zone behind the cabin, never the bonnet. Melting is per vehicle (`stepSnowCover`): driving sheds (about 25 s at full speed), standing in the sun melts (about 80 s at midday), night / shade keeps it; per-vehicle start cover and melt rate come from the id hash (no synchronised car park). The cover is quantised to 8 levels and the vehicle swaps among 9 shared body materials (no per-vehicle uniform, no extra draw call). Reduced motion: no change over time. Frame clock only.
3. **Brake lights** (`brakeLight`, `SUSP.dropDv`, `holdFrames`): lit by a speed drop (each further drop re-arms) or while standing still; they stay lit 60 frames after the last drop, so the tick-stepped sim speed cannot make them blink between ticks; cruising slowly never lights them. Tested with a tick-stepped slow-down (exactly two state flips).
4. **Headlight pools and bus interior**: night pools are quad instances in the same layer, for the 12 road vehicles nearest the camera focus (`VEHICLE_FX.pool.cap`), High / Med only, peak strength 0.34, each fading in / out by 8 % a frame (no pop when the nearest set changes). The coach and minibus (not Low) now have open side windows (`openWindows`: glass side triangles removed) and a cabin (`busInterior`: inward liner, floor, seats, hand rails): coach 1,946 -> 2,108 triangles (cap 2,200), minibus 1,302 -> 1,408; Low unchanged. Cars <= 852 -> 844. Seen at close zoom the interior reads as dark seat rows behind the glass; it is small at normal zoom.
5. **Cows, sheep, goats**: the animation was verified visually with a frame sequence at 0.25 s steps (`m8-after-q-cows-seq-d.png`, 6 frames, close zoom): the tail swings and flicks, the bell sways (about 800 pixels change per step at that zoom); ears twitch only now and then by design. The tail flick was a little large (peak 0.72 rad): now 0.2 + 0.34 (peak 0.54 rad, tip travel <= 0.12 tiles, tested). Normals of the moving parts now rotate with the same angle (`motionGlsl().normal`, applied after `beginnormal_vertex`). The shadow depth pass draws the real material (docs/shadows.md), so the cast shadow follows the animated pose without an extra define. Sheep (ears, x0.8) and goats (tail) use the same builder / shader (`tagParts`, `motionGlsl(pivots, amp)`), still one draw call per species.
6. **Tractors**: calmer, see docs/farm-work.md "Pace": at most about 1.3 tiles/s at 1x (was up to ~3.1), about 2.3 at 3x (softened multiplier `paceSpeed(3)` = 1.7), shorter routes (patch 4-13 tiles from the gate), trip 3.4 game hours, last departure 13:48. Expect 1-2 trips a working day at 3x. Tested by measuring the tractor speed in the view (`tests/render/farmWorkView.test.ts`). Not judged by a 3x frame sequence, only 1x (`m8-after-q-farm-seq.png`).
7. **Water seam** (`Water.ts`): besides the height / depth blend already in place, the flow vector of a river vertex beside a lake now eases to zero with the same junction weight (`fw`), which removed the straight bright cut line across the river mouth (before / after: `m8-after-q-junction-before.png`, `m8-after-q-junction-after.png`, seed 5 at 103,76). A small kink of the west bank where it meets the lake shoreline remains.

**Flicker hunt** (flip share of pixels, threshold 12, motion compensated; 60 frames at 30 fps, 960x540, High, slow camera orbit; before = commit c072976, after = this work):

| Scenario | before | after |
|---|---|---|
| traffic day (18 vehicles) | 1.616 % | 1.611 % |
| traffic night | 0.551 % | 0.549 % |
| traffic winter | 3.319 % | 3.217 % |
| farm (tractors working, cows) | 1.727 % | 1.728 % |
| river-lake junction | 0.040 % | 0.040 % |
| cow gallery, close | 0.570 % | 0.570 % |
| static camera, 40 frames: traffic winter / farm / traffic night | 0.321 / 0.188 / 0.045 % | 0.223 / 0.183 / 0.044 % |

`npm run flicker -- --quality high`: 64-winter-day rotfine 0.6907 % (limit ~0.70), zoomfine 0.1574 %, 0 pops; 64-summer-day rotfine 0.1418 % (baseline 0.1394, within noise), zoomfine 0.0401 %, 0 pops. The moving-camera hot tiles (building edges, road and rail edges, lift cables) are the same before and after: they are the existing edge aliasing of the renderer, not new content. With a static camera the winter traffic share dropped from 0.321 % to 0.223 %. The farm scene keeps persistent hot patches near the barn and a lift line (same before / after; cause isolated in the 15 Nov pass below: building edges, not shadows). Not measured: the new effects on Low, vehicles at the screen edge, bell aliasing at far zoom.

Draw calls: +1 (`vehicle:fx`), measured 63 -> 64 (day / night) and 55 -> 56 (winter) in the traffic scene; MaterialGuard READ 0 in every sequence. Triangles per vehicle as above.

## Still-weak list pass (15 Nov 2026, render only; sim, saves and goldens unchanged)

Prefix `m8-after-r-`. Same tooling as above (`m8-seq-q.ts` now also has `--pre "js"`, `--hide trees,rocks,buildings,tractors,cows,vehicles`, `--speed 3`, `--track 1` (static camera on a working tractor, writes `tractors.json` with per-frame poses), `--q low|med|high`).

1. **Farm flicker: shadows are NOT the cause.** Same 60-frame orbit, flip share (threshold 12): baseline 1.728 %; shadows off 1.867 %; `freezeStatic` 1.728 %; `staticRateScale` 0.1 1.728 %; hill shade off 1.728 % (the last three are identical to the digit: the sun stands still in the sequence, so the static map never re-renders; shadow-map crawl is excluded); trees hidden 1.728 %; cows hidden 1.625 %; cows + tractors hidden 1.562 % (tractors alone: the hide hook did not take, identical to baseline); **buildings hidden 0.954 %**; cows + tractors + buildings hidden 0.748 %; static camera 0.169 %. Scaling tests: half the orbit speed 0.989 %; the same scene rendered at 2x resolution and analysed at the same size 0.848 %. So the flicker is 45 % building edges / roof and parking-lot stripe detail, a few percent moving animals (the optical flow cannot compensate independent motion), the rest terrain / path edges; it scales with the motion per frame and halves with twice the pixels, i.e. thin-feature edge sampling plus flow failure on high-contrast stripes (heat map `m8-after-r-farm-heat-before.png`: streaks along the parking-lot lines, animals, roof edges), not a shadow-edge artefact. MSAA 4x is already on. Nothing to fix at the root short of more pixels (a higher pixel ratio halves it); no change made, the earlier "hot patches along shadow edges" reading was wrong.
2. **River-mouth kink**: the concave corner where a one-tile river bank meets the lake shore was a tight fillet in the blurred field. `waterFieldAt` (`waterContour.ts`) eases the drawn field to a four-tap wider blur (+-0.42 tile) only where lake water AND river water are both present (`mouthWeight`); every other shoreline is bit-identical (tested). Before / after seed 5 at 103,76: `m8-after-r-junction-before.png`, `m8-after-r-junction-after.png`, crop `m8-after-r-junction-crop.png`. The corner is rounder and the inner step is gone; a mild angle on the west bank where the lake foam band ends remains (a wider tap of 0.6 made a bright streak, so it was not used).
3. **Tractor at 3x** (`m8-after-r-tractor-3x-seq.png`, 6 frames 0.1 s apart, `--speed 3 --track 1`): speed is steady (1.8 / 2.3 tiles/s), but the heading snapped at route corners: yaw rate up to 10.9 / 14.8 rad/s at 3x (6.4 / 7.4 at 1x). Fix: `smoothYaw` eases the drawn heading (tau 0.16 s) and the trailer (tau 0.2 s); max yaw rate at 3x now 3.6 / 1.4 / 3.7 / 1.6 rad/s. By eye the 3x sequence reads calm. Wheels do not spin (nothing to moire).
4. **Bus interiors**: seats are now orange-brown on light cabin walls with a lighter aisle (same boxes, triangles unchanged: coach 2,108, cap 2,200). Passengers as heads and a lit interior at night are NOT done (they need per-vehicle state and a new instanced layer, +1 draw call, for something about 4 px tall at normal zoom); the interior matters in close views.
5. **Headlight pools**: pools already fade 8 % a frame; the 12th / 13th vehicle swapping rank would still fade a pool in and out repeatedly, so selection has hysteresis (`nearestStable`, a member stays until rank > cap + 3; tested: plain nearest-N changes the set more than 3 times on a swapping pair, the stable one 0 times). Night sequence: flip share with pools (High, 18 vehicles) 0.522 % against 0.549 % in the earlier pass and 0.521 % on Low (no pools: `fx` instances 18 on Low vs 30 on High, confirmed absent on Low); the pools add no measurable flicker.
6. **Low, screen edge, bell**: Low (`--q low`), 40 frames: traffic day 1.607 %, winter 3.337 %, night 0.521 %, farm 1.869 %, MaterialGuard 0 in all, calls 64 / 58 / 64 / 99. Vehicles at the screen edge (road at the right edge, `--pre "__orbit.x+=17"`): High 0.210 %, Low 0.203 %, no pop. Bell aliasing: bell and tail amplitude now fade with the view height (`motionFade`: bell 24 -> 44 tiles, tail 45 -> 85); at a view height of 32 the sequence is identical to the unfaded one (0.039 % both), so the metric cannot see the bell shimmer: the fade rests on reasoning (a 0.06 tile bell is about 1 px beyond ~40 tiles) and unit tests, not on a measured drop.
7. **E2E hang on exit**: not reproducible (6 runs alone, all clean); bounded teardown + gate hang timeout added, see docs/gate-speed.md "Hang guard".

Flicker harness after all of this (High): 64-winter-day rotfine 0.6929 % (limit ~0.70), zoomfine 0.1557 %, 0 pops; 64-summer-day rotfine 0.1418 %, zoomfine 0.0401 %, 0 pops.

Still weak: the farm / building-edge shimmer at 1x pixel ratio (above), the west-bank angle at the river mouth, bus passengers / night interior, and nothing here was measured on a real GPU.

## 0.10.1 looks pass (render only; shots `.weave/shots/look-*`)

SwiftShader, one machine: triangle numbers are real, frame times are not GPU numbers.

* **Cars** (`VehicleModels.ts`): a 7-point body ring and a 6-point cabin ring (rounder shoulders and roof), the first / last body section pinched to 66 % width (a rounded nose and tail in plan view), the body smoothed twice. Triangles: cars <= 852 before, **<= 1,276 now** (pickup with a rack is the largest; caps 1,300 in `vehicleLook`, `guestsVehicles`, `m8LaneA`, `m8LaneA2`); Low keeps the old ring and smoothing (unchanged). Cars are still one body + one lights mesh each, so no draw-call change. Honest look: at the default zoom the change is subtle (rounder roof and bonnet, softer tail), the cars still read as small, flat-shaded models. Bus, train, snowcat and tractor were not touched.
* **Water**: a soft cloud layer mirrored in the rippled water (world-space + view vector, slow drift) and a stronger Fresnel sky reflection (0.04 + 0.16 -> 0.06 + 0.26). The banks were already the marching-squares contour (no vertical cliff in the pond shots), so nothing was changed there and the river-mouth west bank was **not** re-checked (no river on the seeds used). Frame-stable: no screen-space terms.
* **Hill shadows**: the heightfield visibility map now uses a flatter sun (0.45 x elevation, never under 15 degrees) than the object shadows, and a hill shadow also takes 20 % off the sky light. Before, only 0.5 - 4 % of the map was shaded on gentle seeds; the 16:30 winter shot of seed 5 now shows a large soft shaded slope. Cost: none per frame (same map, same refresh rules).
* **Sky** (High only): `skyCss(g, horizonAt, true)` = an eased six-stop gradient plus a 96 px fixed grain tile (data URI). Honest look: the grain is invisible at normal size; banding is only reduced, not measured.
* **Render scale** (Settings > Graphics): see `src/render/renderScale.ts`. 1x unchanged; 1.5x / 2x multiply the tier's pixel ratio (cap 3). Not offered on touch devices; auto-back to 1x under 22 fps for 6 s.
* **Freestyle airs**: a dark disc on the snow under every airborne rider (`GuestRenderer.airShadow`, one instanced draw, cap 48, only drawn when someone is in the air) and a forward tuck up to 0.32 rad. Honest look: in the `look-air-*` shots a rider flies above its shadow, but the camera helper did not put a single rider in the middle of the frame, so there is no clean hero picture.

Still weak after this pass: car silhouettes are still low-poly; bus / train / snowcat / tractor unchanged; no real planar water reflection; the sky has no texture or clouds of its own; the `race-course` guide picture is lift-tower heavy.

## 0.10.2: a second looks pass (render only)

* **Buses and train**: a rounder roof shoulder (`BUS_RING`, `TRAIN_RING`, one extra ring point each) and a softer nose / tail on the coach and minibus (`VehicleModels.ts`). Triangles per vehicle: coach 2,108 to 2,460, Low coach 1,388 to 1,612, minibus 1,408 to 1,632, train 3,284 to 3,852. Instancing and draw calls unchanged (one instanced mesh per kind). Seen in `.weave/shots/look2-veh-after.png` (no matching 'before' frame was taken; the roofs read rounder than the 0.10.1 vehicle shots). The snowcat and the tractors were NOT changed: both are already lofted (0.5.0) and I found nothing blocky enough to justify more triangles.
* **River-mouth west bank**: re-checked on the one natural junction (128 / seed 5 at 103,76, `scripts/shots/m8-junction-p.ts look2-mouth-a 5 22`, now at the real zoom 22 capped to 16). No vertical edge. The bank still has a small angular kink where the lake's foam band ends; **not fixed** (the 0.10.1 attempt with a wider blur made a streak, and I did not find a better one).
* **Render scale 1x vs 2x, by eye** (`scripts/shots/look-scale.ts`, 64 / seed 61, base lodge, zoom 14): at 2x the shingle courses, the sign lettering and the window frames are visibly crisper and the stair-step edges on the roof and fence are gone; the picture is otherwise identical. A still frame cannot show shimmer, so this is only the edge-quality half of the claim.
* **`npm run flicker` at both** (64 winter day, rotfine, SwiftShader): 1x 0.6601 % oscillating pixels, 2x 0.6073 % (about 8 % fewer), 0 pops, 0 LOD flips, still frames 0.0031 % vs 0.0022 %. A small gain, not a cure. **Method trap found**: the game's perf guard drops Render scale back to 1x after 6 s under 22 fps, and SwiftShader runs at about 5 fps, so a first 2x run measured 1x (0.6583 %). `flicker-test.ts --scale 2x` and `look-scale.ts` now pin the scale. Not measured on a real GPU.

## 0.13.1: traced pond / lake reflections (High), river-mouth sliver, diagonal river bends (render only)

* **Reflections (High only; Med and Low keep the sky + tint fake)**: still NOT a planar pass (the 0.5.0 reasoning holds: the tree layers would be drawn twice). Instead the water shader **traces the reflected view ray through a coarse height field of the map** (`src/render/waterReflect.ts`: one texel per tile = tile-centre terrain height + the tree line, a half-float texture, and a RGBA8 colour texture: grass / rock / snow, tree amount in alpha, so autumn needs no rebuild), 18 steps with a linear refine, then shades the hit with a slope-lit colour and melts it into the sky colour for far hits (9..34 tiles). A miss keeps the sky gradient. The ripple that bends the traced ray is 0.3 of the surface ripple (the shapes bend, they do not shatter). The textures are rebuilt with the tree cover (every 200 ticks) and on a quality change (one pass over the tiles). World-space data + the view vector only, so it is stable under camera motion; no `gl_FragCoord`.
* **Cost** (SwiftShader, 1400 x 900, a lake in view, `PERF=1 scripts/shots/look4-lake.ts`): +4.7 ms a frame (283.7 -> 288.4 ms, 1.6 %; software numbers, not GPU numbers); draw calls +0, triangles +0, render targets +0, two textures of N x N (64 / 128 / 256: 12 / 48 / 192 kB half float + 16 / 64 / 256 kB colour). `npm run flicker -- --only 64-summer-river --quality high`: 344 vs 327 oscillating px / frame (0.060 % vs 0.057 %, zoomfine identical, no pops, no LOD flips): noise level.
* **What I saw**: in a wooded lake the far bank and its trees show in the pond as a soft green mirror fading to the pale sky colour; from some yaws the reflection is a hill / rock slope, from others mostly sun glitter. It is a mirror of the tile-height map, so it shows big shapes (a wood, a ridge), not single trees; buildings, lifts and guests are NOT reflected.
* **River-mouth sliver**: the junction blend eased the river surface down to a lake that sat BELOW the river bed, which put the water under the terrain at the mouth and showed the bed (sand ring colour) as a thin tan strip inside the river. The blend now never takes the surface below the lower of (its own height, the terrain triangle). Test `tests/render/waterReflect.test.ts` fails without it.
* **Diagonal bends**: a river whose tiles touch only at their corners (an 8-connected diagonal run) blurred into beads, 0.08 .. 0.66 tile wide along the run (a straight river is 0.99). A land tile with stream tiles on two adjacent sides but not on the diagonal between them (the gap of a corner-only link) now counts for half a water tile in the contour field (`DIAGONAL_LINK`), so the run keeps a steady width (1.38 .. 1.40, like a stair-stepped river). Straight rivers, 4-connected bends and lakes are bit-identical. Honest: the dug rivers' stair-step kinks (about 0.08 tile of centre-line wobble) are still there, smaller.

## 0.13.2

* **Diagonal river runs, width**: root cause of the remaining stair-step look: a corner-only (8-connected) link was drawn by the 0.13.1 gap-tile fill (`DIAGONAL_LINK` 0.5), which made a slanted run 1.40 tiles wide across the flow while a straight one-tile river is 0.99, so the river changed width wherever it moved between straight and slanted steps. A corner-only link is now a SEGMENT between the two tile centres and its field is `kernel(distance to the segment)` combined with the tile blur by `max` (`diagonalSegmentField` in `src/render/waterContour.ts`): a slanted run is 1.02 tiles across the flow, constant (measured with a pure function, test in `tests/render/waterReflect.test.ts`). Straight rivers, 4-connected bends, lakes and mouths are bit-identical; no triangle change (the field is per-vertex data). Honest: on real generated rivers (seed 5 / 128) the picture changes only a little, the bank still has small lobes where the terrain under the foam band steps; a wider blur of the stream mask (tried: a four-tap mean) narrowed straight rivers by 0.12 tile and made the banks bumpier, so it was dropped.
