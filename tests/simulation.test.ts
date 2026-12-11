import { describe, expect, it } from 'vitest';
import { SUN_MOSS } from 'floragen';
import {
  applySoilMoistureToEnv,
  createInitialPlant,
  createOfflineEnvEstimator,
  DEFAULT_ENVIRONMENT,
  diagnoseDeathCause,
  evaporateSoilMoisture,
  stepPlantOnce,
  syncPlantLive,
  syncPlantOffline,
} from '@/services/simulation';
import {
  applyWeatherToEnvironment,
  getAutoWeatherForTimestamp,
} from '@/services/weather';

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

  it('evaporates soil moisture faster in bright sun than at night and throttles dry soil nutrients', () => {
    const sunnyMoisture = evaporateSoilMoisture(
      80,
      { lightLevel: 95, tempLevel: 80, isRestingCycle: false },
      4
    );
    const nightMoisture = evaporateSoilMoisture(
      80,
      { lightLevel: 10, tempLevel: 30, isRestingCycle: true },
      4
    );

    expect(sunnyMoisture).toBeLessThan(nightMoisture);

    const overnightSafe = evaporateSoilMoisture(
      26,
      { lightLevel: 10, tempLevel: 30, isRestingCycle: true },
      12
    );
    expect(overnightSafe).toBeGreaterThanOrEqual(25);

    const dryEnv = applySoilMoistureToEnv(DEFAULT_ENVIRONMENT, 10);
    expect(dryEnv.nutrients).toBeLessThan(DEFAULT_ENVIRONMENT.nutrients);
  });

  it('hydrates soil during rain and adjusts light/temp per weather profile', () => {
    const rainyMoisture = evaporateSoilMoisture(
      40,
      { lightLevel: 50, tempLevel: 50, isRestingCycle: false },
      2,
      'rainy'
    );
    expect(rainyMoisture).toBeGreaterThan(40);

    const rainyEnv = applyWeatherToEnvironment(DEFAULT_ENVIRONMENT, 'rainy');
    expect(rainyEnv.lightLevel).toBeLessThan(DEFAULT_ENVIRONMENT.lightLevel);
    expect(rainyEnv.tempLevel).toBeLessThan(DEFAULT_ENVIRONMENT.tempLevel);

    const w1 = getAutoWeatherForTimestamp(1_700_000_000_000, 42);
    const w2 = getAutoWeatherForTimestamp(1_700_000_000_000, 42);
    expect(w1).toBe(w2);
  });

  it('recomputes diurnal light in auto mode even when baseEnv came from night', () => {
    const nightStart = new Date('2026-12-11T23:00:00').getTime();
    const noonNextDay = new Date('2026-12-12T12:00:00').getTime();
    const { estimator } = createOfflineEnvEstimator(
      { ...DEFAULT_ENVIRONMENT, timestamp: nightStart, lightLevel: 8, isRestingCycle: true },
      75,
      42,
      'sunny',
      'auto',
      false,
      'auto'
    );
    const noonEnv = estimator(noonNextDay);
    expect(noonEnv.isRestingCycle).toBe(false);
    expect(noonEnv.lightLevel).toBeGreaterThan(70);
  });

  it('diagnoses death cause for lifespan and drought', () => {
    const now = 1_700_000_000_000;
    const oldPlant = {
      ...createInitialPlant(SUN_MOSS.id, now, 42),
      healthStatus: 'dead' as const,
      ageHours: SUN_MOSS.maxLifespanHours,
    };
    expect(diagnoseDeathCause(oldPlant, 60)?.title).toBe('Hết vòng đời tự nhiên');

    const dryPlant = {
      ...createInitialPlant(SUN_MOSS.id, now, 42),
      healthStatus: 'dead' as const,
      ageHours: 50,
    };
    expect(diagnoseDeathCause(dryPlant, 10)?.title).toBe('Đất quá khô hạn');
  });
});
