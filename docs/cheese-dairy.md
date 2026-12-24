# Cheese Dairy (0.18.0)

Player guide: `site/guide/village-and-sky.md`. Owner decisions 2026-12-23: ONE building with a shop counter, level 2, $8,500, $11 basket, on a road; Alpine Farm bonus in summer +15 % within 12 tiles; Almabtrieb +25 %; several copies with shared demand. Numbers in `src/config/indoor.ts` (`DAIRY`).

| | |
|---|---|
| Building | `cheeseDairy`, Services, 4 x 3, road (alt footpath), flat-ish site |
| Unlock / cost | level 2 (optional), $8,500, $24 a day, 2 staff, capacity 16 |
| Sale | $11 a basket (`PRICE_TABLE.cheeseDairy`, ledger line **shops**), 5 ticks, 08:00 - 19:00 all year, takes 0.15 off the hunger (a tasting plate, never a meal) |
| Appeal | [solo 0.18, couple 0.45, family 0.4, vip 0.36, budget 0.22, adventure 0.09]; Senior 0.5 |
| Energy | the cold room, 0.8 $ a day all year |
| Rating | Facilities +1.0, capped overall with the museum (+1.5) |

## Bonuses (derived each call, never saved)

- **Farm cheese**: an active `alpineFarm` within 12 tiles (centre to centre) in summer: appeal x1.15 and the "Farm cheese" line on the card (`AttractionSystem.farmCheese`, pure `dairyNearFarm`).
- **Almabtrieb**: while the `almabtrieb` event is active (an Alpine Farm herd in autumn): appeal x1.25.
- **Bad weather**: the dairy's weather score is 0.5 of the museum's 0.8 per pull point; guests pick the best-scoring activity, so a smaller term would let the museum take every guest on a bad day (measured: 1 basket vs 127 visits).
- **Several dairies** share demand: `dairyCrowd(n)` (2 = 0.8, 3 = 0.67).

No milk stock and no supply chain; the Alpine Farm stays summer-only and unchanged.

## Economy (analysis:roi, 5 seeds)
One dairy: net **+$9,524** a year +-$2,082, payback 161 days (a cheap, small building; the museum is +$7.5k). Three: -$7,662 (shared demand, never pays back). First untuned guesses were $16-33k a year: appeal, not only the pull, sets the idle choice.

## Tests and checks
`tests/sim/attractions/indoor.test.ts` (farm radius / summer only, Almabtrieb, shared demand), `npm run museum:sanity`.
