/**
 * Per-scenario bot policies (M5.3 Task 15): the scripted player of `bot.ts` gets a different opening and a different expansion wish list
 * per scenario concept (family priorities, snowmaking first, summer attractions first, safety first ...). Sim-only; the policies only
 * choose WHAT the bot builds, never bypass a rule. Used by the headless calibration (docs/scenarios.md) and tests/game/scenarioBots.test.ts.
 */
import type { StarterOptions } from './starterResort';
import type { Bot } from './bot';
import { afterWorkScript, ecoScript, freestyleScript, lakesideScript, raceTownScript, rescueScript, wellnessScript } from './botScripts';

/** [building type, max count at map size 64 / 128 / 256]. */
export type Wish = readonly [string, readonly [number, number, number]];

export interface BotPolicy {
  id: string;
  /** Options of the opening chain (cannon count, lift kinds, ...). */
  starter?: StarterOptions;
  /** Replaces the default expansion wish list (priority order). */
  wishes?: readonly Wish[];
  /** Winter campaigns in order (default budget, families, brand). */
  marketing?: readonly string[];
  /** `respectBudget` opening services in order (default `BUDGET_OPENING`). */
  budgetOpening?: readonly string[];
  /** Paint a hiking and a biking trail along every lift line in the opening. */
  trails?: boolean;
  /** Scenario content the generic wish list cannot do (mark a race course, a snow park, book events, a spa by the spring): called once after the opening chain and once a day. */
  script?: { opening?(bot: Bot): void; daily?(bot: Bot): void };
}

const POLICIES: Record<string, BotPolicy> = {
  'first-tracks': { id: 'first-tracks' },
  // families first: kids' ground + playground + family lodging before shops and bars
  'family-valley': {
    id: 'family-valley',
    // the ski school comes with the opening (the playground and the kids' ground need it; the budget opening skips the full starter that normally places it)
    budgetOpening: ['ticketOffice', 'parking', 'lodge', 'skiSchoolHQ', 'groomerGarage', 'patrolHub', 'firstAid', 'chalet', 'toilets'],
    marketing: ['families', 'budget', 'brand'],
    wishes: [['playground', [1, 2, 2]], ['kidsGround', [1, 2, 3]], ['apartment', [1, 2, 3]], ['chalet', [2, 3, 4]], ['cafe', [1, 2, 3]], ['parking', [1, 2, 2]], ['rental', [1, 1, 2]], ['lodge', [1, 2, 3]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
  },
  // snowmaking first: a big cannon field + reservoir in the opening chain, grooming kept
  'powder-dreams': {
    id: 'powder-dreams',
    starter: { cannons: 10 },
    // reservoir + cannons right after the village basics (the budget opening skips the snowmaking of the full starter); 10 cannons only while the cash lasts
    budgetOpening: ['ticketOffice', 'parking', 'lodge', 'reservoir', 'snowCannon', 'groomerGarage', 'patrolHub', 'firstAid', 'chalet', 'toilets'],
    marketing: ['budget', 'brand', 'families'],
    wishes: [['reservoir', [1, 2, 2]], ['rental', [1, 1, 2]], ['chalet', [2, 3, 4]], ['parking', [1, 2, 2]], ['cafe', [1, 2, 3]], ['lodge', [1, 2, 3]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
  },
  // summer attractions first + trails
  'summer-escape': {
    id: 'summer-escape',
    trails: true,
    wishes: [['alpineFarm', [1, 1, 2]], ['adventurePark', [1, 1, 2]], ['rental', [1, 1, 2]], ['beach', [1, 1, 1]], ['chalet', [2, 3, 4]], ['cafe', [1, 2, 3]], ['parking', [1, 2, 2]], ['lodge', [1, 2, 3]], ['shop', [1, 2, 3]]],
  },
  // big map: more lifts, bigger reserve
  'alpine-giant': {
    id: 'alpine-giant',
    wishes: [['rental', [1, 1, 2]], ['chalet', [2, 3, 5]], ['lodge', [1, 2, 4]], ['parking', [1, 2, 3]], ['apartment', [0, 1, 3]], ['cafe', [1, 2, 3]], ['shop', [1, 2, 3]], ['playground', [1, 1, 1]], ['liftWorkshop', [1, 1, 1]], ['adventurePark', [1, 1, 2]], ['beach', [0, 1, 1]]],
  },
  // safety first: rangers + extra first-aid + warning signs before comfort
  'safe-slopes': {
    id: 'safe-slopes',
    wishes: [['rangerStation', [1, 1, 2]], ['firstAid', [2, 3, 4]], ['rental', [1, 1, 2]], ['chalet', [2, 3, 4]], ['parking', [1, 2, 2]], ['cafe', [1, 2, 3]], ['lodge', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]], ['shop', [1, 2, 3]]],
  },
  // 0.10.0: race courses, race days and the World Cup (docs/scenarios.md)
  'race-town': {
    id: 'race-town',
    marketing: ['budget', 'brand', 'families'],
    wishes: [['rental', [1, 1, 2]], ['chalet', [2, 3, 4]], ['lodge', [1, 2, 3]], ['parking', [1, 2, 2]], ['cafe', [1, 2, 3]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
    script: raceTownScript,
  },
  // a snow park, a halfpipe and Park Jam days
  'freestyle-valley': {
    id: 'freestyle-valley',
    marketing: ['budget', 'brand', 'families'],
    wishes: [['rental', [1, 1, 2]], ['chalet', [2, 3, 4]], ['lodge', [1, 2, 3]], ['parking', [1, 2, 2]], ['cafe', [1, 2, 3]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
    script: freestyleScript,
  },
  // a Hot Spring Spa, a Luxury Hotel and a chapel
  'wellness-retreat': {
    id: 'wellness-retreat',
    marketing: ['budget', 'brand', 'families'],
    wishes: [['rental', [1, 1, 2]], ['chalet', [2, 3, 4]], ['parking', [1, 2, 2]], ['cafe', [1, 2, 3]], ['lodge', [1, 2, 3]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
    script: wellnessScript,
  },
  // 0.13.0: the run-down resort (docs/scenarios.md "Second Chance Peak"): the script fixes it, the wish list only adds the things it does not name
  'second-chance-peak': {
    id: 'second-chance-peak',
    marketing: ['budget', 'families', 'brand'],
    wishes: [['rental', [1, 1, 2]], ['cafe', [1, 2, 3]], ['parking', [1, 2, 2]], ['shop', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
    script: rescueScript,
  },
  // 0.14.0: one summer on the lake (docs/scenarios.md "Lakeside Summer"): trails along the lift, summer activities, a downhill course + race, the music festival
  'lakeside-summer': {
    id: 'lakeside-summer',
    trails: true,
    budgetOpening: ['ticketOffice', 'lodge', 'chalet'],
    wishes: [['chalet', [2, 3, 4]], ['cafe', [1, 2, 3]], ['lodge', [1, 2, 3]], ['shop', [1, 2, 3]], ['beach', [0, 1, 1]], ['adventurePark', [1, 1, 2]]],
    script: lakesideScript,
  },
  // 0.15.0: one winter of evenings (docs/scenarios.md "After Work Hill"): the script lights runs, adds pistes and lifts and keeps the services coming; the generic wish list covers the rest
  'after-work-hill': {
    id: 'after-work-hill',
    marketing: ['budget', 'families', 'brand'],
    wishes: [['chalet', [2, 3, 4]], ['cafe', [1, 2, 3]], ['shop', [1, 2, 3]], ['parking', [1, 2, 2]], ['rental', [1, 1, 2]], ['liftWorkshop', [1, 1, 1]]],
    script: afterWorkScript,
  },
  // 0.17.0: clean power, a whole forest, the train (docs/scenarios.md "A Breath of Fresh Air"): the script builds the generators, the station, the Eco Centre and more lifts; the generic list covers the rest
  'breath-of-fresh-air': {
    id: 'breath-of-fresh-air',
    marketing: ['budget', 'families', 'brand'],
    wishes: [['chalet', [2, 3, 4]], ['cafe', [1, 2, 3]], ['shop', [1, 2, 3]], ['parking', [1, 2, 2]], ['rental', [1, 1, 2]], ['lodge', [1, 2, 3]], ['liftWorkshop', [1, 1, 1]]],
    script: ecoScript,
  },
};

export const policyFor = (id: string): BotPolicy | null => POLICIES[id] ?? null;
