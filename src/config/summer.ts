/**
 * Summer activities (0.14.0, Lakeside Summer, docs/scenarios.md): the buildings that make a summer resort more than a lift and a trail. The scenario fact `summerActivities`
 * counts how many DIFFERENT kinds stand (active) at once; several buildings of one kind count once, and the viewpoint and the treehouse are one kind. Derived, never saved.
 */
export const SUMMER_ACTIVITY_KINDS: readonly (readonly string[])[] = [
  ['campground'], ['pettingZoo'], ['viewpoint', 'treehouse'], ['quadBase'], ['crag'], ['raftingBase'], ['canyoningBase'], ['tackleHut'], ['spa'], ['alpineCoaster'], ['adventurePark'],
];

/** How many different summer activity kinds have at least one active building among `types`. */
export const countSummerActivities = (active: Iterable<string>): number => {
  const have = new Set(active);
  return SUMMER_ACTIVITY_KINDS.filter((kind) => kind.some((t) => have.has(t))).length;
};
