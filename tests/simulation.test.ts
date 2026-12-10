import { describe, expect, it } from 'vitest';
import { SUN_MOSS } from 'floragen';
import {
  createInitialPlant,
  DEFAULT_ENVIRONMENT,
  stepPlantOnce,
  syncPlantLive,
  syncPlantOffline,
} from '@/services/simulation';

describe('Floragen simulation integration', () => {
  it('creates an initial plant deterministically', () => {
    const now = 1_700_000_000_000;
    const p1 = createInitialPlant(SUN_MOSS.id, now, 42);
    const p2 = createInitialPlant(SUN_MOSS.id, now, 42);

    expect(p1).toEqual(p2);
    expect(p1.speciesId).toBe(SUN_MOSS.id);
    expect(p1.growthStage).toBe('seed');
  });

  it('advances plant simulation on stepPlantOnce', () => {
    const now = 1_700_000_000_000;
    const plant = createInitialPlant(SUN_MOSS.id, now, 42);
    const { state: next } = stepPlantOnce(plant, {
      ...DEFAULT_ENVIRONMENT,
      timestamp: now + 5 * 60_000,
    });

    expect(next.ageHours).toBeGreaterThan(plant.ageHours);
    expect(next.lastUpdatedAt).toBeGreaterThan(plant.lastUpdatedAt);
  });

  it('simulates offline elapsed time when >= 1 minute has passed', () => {
    const now = 1_700_000_000_000;
    const plant = createInitialPlant(SUN_MOSS.id, now, 42);
    const twoHoursLater = now + 2 * 60 * 60 * 1000;

    const { state: synced } = syncPlantOffline(plant, DEFAULT_ENVIRONMENT, twoHoursLater);

    expect(synced.ageHours).toBeGreaterThan(plant.ageHours);
    expect(synced.lastUpdatedAt).toBe(twoHoursLater);
  });

  it('advances plant continuously during 1-minute live ticks', () => {
    const now = 1_700_000_000_000;
    const plant = createInitialPlant(SUN_MOSS.id, now, 42);
    const oneMinuteLater = now + 60_000;

    const { state: live } = syncPlantLive(plant, DEFAULT_ENVIRONMENT, oneMinuteLater);

    expect(live.ageHours).toBeGreaterThan(plant.ageHours);
    expect(live.lastUpdatedAt).toBe(oneMinuteLater);
  });

  it('scales elapsed simulation time when timeScale > 1', () => {
    const now = 1_700_000_000_000;
    const plant = createInitialPlant(SUN_MOSS.id, now, 42);
    const oneRealMinLater = now + 60_000;

    const { state: scaled } = syncPlantLive(
      plant,
      DEFAULT_ENVIRONMENT,
      oneRealMinLater,
      60,
      now
    );

    expect(scaled.ageHours).toBeCloseTo(1, 3);
    expect(scaled.lastUpdatedAt).toBe(now + 60 * 60_000);
  });
});
