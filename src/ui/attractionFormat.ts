import type { AttractionInfo } from '@/sim/attractions/Attraction';
import { formatMoney } from './format';
import { sentence } from './text';

export function formatPriceLabel(price: number, billing: AttractionInfo['billing']): string {
  const unit = billing === 'perHour' ? '/hour' : billing === 'perNight' ? '/night' : '/use';
  return `${formatMoney(price)}${unit}`;
}

export function formatStaff(staff: number, required: number): string {
  if (required <= 0) return 'Staff: none needed';
  const tag = staff < required ? ' (understaffed: reduced capacity)' : staff > required ? ' (extra: faster service)' : '';
  return `Staff: ${staff}/${required}${tag}`;
}

/** Inspector lines for an attraction: status/reason, usage, queue, price, staff, revenue. */
export function formatAttractionStats(i: AttractionInfo): string[] {
  return [
    i.open ? 'Open' : sentence(i.reason ?? 'Closed'),
    `In use ${i.users}/${i.capacity} · Queue ${i.queue}`,
    `Guests served: ${i.served}${i.balked + i.reneged > 0 ? ` (${i.balked + i.reneged} gave up)` : ''}`,
    `Revenue: ${formatMoney(i.revenue)}`,
    ...(i.busiestHour ? [`Busiest hour: ${String(i.busiestHour.hour).padStart(2, '0')}:00 (${Math.round(i.busiestHour.share * 100)}% of revenue)`] : []),
    `Price: ${formatPriceLabel(i.price, i.billing)}`,
    formatStaff(i.staff, i.staffRequired),
    `Upkeep incl. wages: ${formatMoney(i.upkeepPerDay)}/day`,
    ...(i.toilet ? [`Used today: ${i.toilet.usesToday}/${i.toilet.perDay} · ${i.toilet.usesToday > i.toilet.perDay ? 'overrun: add more toilets' : 'clean'}`] : []),
    ...(i.rental ? [`Gear out: ${i.rental.skis.out}/${i.rental.skis.cap} skis · ${i.rental.boards.out}/${i.rental.boards.cap} boards${i.rental.shortToday ? ` · ${i.rental.shortToday} guest${i.rental.shortToday === 1 ? '' : 's'} turned away today for lack of ${i.rental.shortBoardsToday === i.rental.shortToday ? 'boards' : 'gear'}: add a Rental` : ''}`] : []),
    ...(i.zoo ? [`Feed: $${i.zoo.feedPrice} a scoop at the gate · ${i.zoo.fed} scoop${i.zoo.fed === 1 ? '' : 's'} sold (kids love it: a happier visit)`] : []),
    ...(i.camp ? [`Pitches: ${i.camp.used}/${i.camp.pitches} tonight · ${i.camp.toilets ? 'toilets in reach: a better night' : 'no toilets within 10 tiles: campers grumble'}`] : []),
    ...(i.hotel ? formatHotelLines(i.hotel) : []),
    ...(i.spa ? formatSpaLines(i.spa) : []),
    ...(i.indoor ? formatIndoorLines(i.indoor) : []),
    ...(i.angling ? formatAnglingLines(i.angling) : []),
    ...(i.crag ? [`${i.crag.guided ? 'Guided climbs: an instructor is on duty' : 'No instructor: half capacity, more mishaps'}${i.crag.mishaps ? ` · ${i.crag.mishaps} minor mishap${i.crag.mishaps === 1 ? '' : 's'} so far (the patrol helps)` : ''}`] : []),
    ...(i.tour ? formatTourLines(i.tour) : []),
    ...(i.beds ? [`Trekker beds: ${i.beds.used}/${i.beds.total} booked tonight · ${i.beds.sold} nights sold`] : []),
  ];
}

/** Hotel inspector lines (docs/hotels.md): rooms and occupancy, nightly rate, the pool (guests in it, heating cost, steam). */
export function formatHotelLines(h: NonNullable<AttractionInfo['hotel']>): string[] {
  const out = [`Rooms: ${h.occupied}/${h.rooms} tonight · ${formatMoney(h.nightly)} a night`];
  if (h.pool) {
    out.push(`Pool: ${h.pool.users}/${h.pool.slots} in the water`);
    out.push(`Pool heating: ${formatMoney(h.pool.heatPerDay)}/day of energy (solar, wind and hydro offset it)${h.pool.steam ? ' · steaming in the cold' : ''}`);
  }
  return out;
}

/** Thermal Spa inspector lines (docs/spa.md): bathers, the heating bill, the Hot Spring bonus, the shared guests when several spas stand. */
export function formatSpaLines(s: NonNullable<AttractionInfo['spa']>): string[] {
  const out = [`Bathers: ${s.bathers}/${s.slots}`, `Heating: ${formatMoney(s.heatPerDay)}/day of energy (solar, wind and hydro offset it)${s.steam ? ' · steaming in the cold' : ''}`];
  if (s.hotSpring) out.push('Hot spring: heating 50% cheaper than a plain spa, a little more popular, mineral water');
  if (s.spas > 1) out.push(`${s.spas} spas share the same guests: each earns less`);
  return out;
}

/** Ski Museum / Cheese Dairy inspector lines (docs/ski-museum.md, docs/cheese-dairy.md): visits or baskets today and in all, the bad-weather pull, the farm label, the shared guests. */
export function formatIndoorLines(d: NonNullable<AttractionInfo['indoor']>): string[] {
  const museum = d.kind === 'museum';
  const out = [`${museum ? 'Visits' : 'Baskets sold'}: ${d.today} today · ${d.total} in all · ${formatMoney(d.income)} taken`];
  if (d.badWeather) out.push(museum ? 'Bad weather: busier today, and a few more guests arrive' : 'Bad weather: a little busier today');
  if (d.farmCheese) out.push('Farm cheese: an Alpine Farm is close by, a little more popular this summer');
  if (d.almabtrieb) out.push('Almabtrieb: the cheese sells better today');
  if (d.copies > 1) out.push(`${d.copies} ${museum ? 'museums' : 'dairies'} share the same guests: each earns less`);
  return out;
}

/** Tackle hut inspector lines (docs/anglers.md): places, ice / noise state, the stock of every water in reach, fish caught. */
export function formatAnglingLines(g: NonNullable<AttractionInfo['angling']>): string[] {
  const out = [`Fishing places: ${g.spots} (${g.piers} on piers) · ${g.keep ? 'Keeping the catch' : 'Catch & release'}`];
  if (g.ice) out.push('Ice fishing: the lakes and ponds are frozen (rivers stay closed)');
  if (g.noisy) out.push('A noisy tour base is within earshot: anglers grumble');
  for (const b of g.bodies) out.push(`${b.name}: ${Math.round(b.stock * 100)}% fish${b.stock < 0.3 ? ' (overfished)' : ''}`);
  out.push(`Fish caught so far: ${g.catches}`);
  return out;
}

/** Tour inspector lines (docs/tours.md): departures today, riders, revenue, next departure, route. */
export function formatTourLines(t: NonNullable<AttractionInfo['tour']>): string[] {
  const hh = (h: number): string => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  return [
    `Departures today: ${t.departuresToday} · ${t.ridersToday} riders · ${formatMoney(t.revenueToday)}`,
    t.riding > 0 ? `On the route now: ${t.riding}` : 'No ride in progress',
    t.next ? `Next departure: ${hh(t.next.hour)}${t.next.tomorrow ? ' tomorrow' : ''}` : 'No departures scheduled',
    t.routeLen > 0 ? (t.water ? `Route: ${t.routeLen} tiles downstream` : `Route: ${t.routeLen} tiles out and back`) : 'No route',
    ...(t.water ? [`${t.water.steep > 0 ? `Steep stream: ${t.water.steep} drop tiles, ${t.water.gorge} rock wall tiles` : `Flow: ${t.water.flow}${t.water.rapids ? `, ${t.water.rapids} rapids tiles` : ''}`} · thrill ${Math.round(t.water.thrill * 100)}%${t.water.mishaps ? ` · ${t.water.mishaps} minor mishap${t.water.mishaps === 1 ? '' : 's'} so far (the patrol helps)` : ''}`] : []),
    ...(t.liftServed !== undefined ? [t.liftServed ? 'A lift that carries sleds serves the run: rides are half as long' : 'No sled lift: the ride includes the walk back up (a gondola or detachable chair next to both ends halves it)'] : []),
    `All time: ${t.totalDepartures} departures · ${t.totalRiders} riders · ${formatMoney(t.totalRevenue)}`,
  ];
}
