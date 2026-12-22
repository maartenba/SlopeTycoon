/** 0.16.0 Snow Tubing Park proximity audio (docs/snow-tubing.md): a faint crowd murmur from the existing bed, silent when far or absent, never louder than a real crowd. */
import { describe, expect, it } from 'vitest';
import { ambienceMix, type AmbienceState } from '../../src/audio/Ambience';
import { PROX } from '../../src/config/audioProximity';

const base: AmbienceState = { season: 'winter', weather: 'clear', hour: 12, zoom: 8, altitude: 0.2, wind: 0.1, water: 0, crowd: 0, lifts: 0, buildings: 0, cows: 0, snowcat: 0, heli: 0 };
const mix = (o: Partial<AmbienceState>) => ambienceMix({ ...base, ...o });

describe('tubing proximity layer', () => {
  it('is silent without a park or when far (zoomed out), identical to the old mix when the field is absent', () => {
    expect(mix({}).crowd).toBe(mix({ tubing: 0 }).crowd);
    expect(mix({ tubing: 1, zoom: 400 }).crowd).toBeLessThan(mix({ tubing: 1 }).crowd);
  });
  it('lifts the crowd murmur near an open park, to at most PROX.tubing.level of a full crowd', () => {
    const near = mix({ tubing: 1 }).crowd, none = mix({}).crowd;
    expect(near).toBeGreaterThan(none);
    expect(near).toBeLessThanOrEqual(PROX.tubing.level + 1e-9);
    expect(PROX.tubing.level).toBeLessThanOrEqual(PROX.spa.level); // as quiet as the other proximity layers
    expect(mix({ tubing: 0.5 }).crowd).toBeLessThan(near);
  });
  it('a real crowd still wins over the park murmur', () => {
    expect(mix({ tubing: 1, crowd: 300 }).crowd).toBeGreaterThan(mix({ tubing: 1 }).crowd);
  });
});
