import {
  BUILTIN_SPECIES,
  SUN_MOSS,
  applyCareAction,
  createPlant,
  simulateOffline,
  stepSimulation,
  type CareAction,
  type EnvironmentSnapshot,
  type PlantState,
  type SeedSpecies,
  type StepResult,
} from 'floragen';

export const DEFAULT_ENVIRONMENT: EnvironmentSnapshot = {
  timestamp: Date.now(),
  source: 'observed',
  lightLevel: 70,
  tempLevel: 60,
  activityLevel: 40,
  audioLevel: 25,
  nutrients: 80,
  isRestingCycle: false,
};

export function getSpeciesById(speciesId: string): SeedSpecies {
  return BUILTIN_SPECIES[speciesId] ?? SUN_MOSS;
}

export function createInitialPlant(
  speciesId = SUN_MOSS.id,
  now = Date.now(),
  seed = Math.floor(now % 1_000_000)
): PlantState {
  const species = getSpeciesById(speciesId);
  return createPlant(species, {
    id: `plant-${now}`,
    seed,
    plantedAt: now,
    initialEnv: {
      ...DEFAULT_ENVIRONMENT,
      timestamp: now,
    },
  });
}

export function createOfflineEnvEstimator(
  baseEnv: EnvironmentSnapshot
): (timestamp: number) => EnvironmentSnapshot {
  return (timestamp: number): EnvironmentSnapshot => {
    const hour = new Date(timestamp).getHours();
    const isNight = hour >= 22 || hour < 6;
    return {
      ...baseEnv,
      timestamp,
      source: 'estimated',
      lightLevel: isNight ? 10 : baseEnv.lightLevel,
      isRestingCycle: isNight,
    };
  };
}

export function syncPlantOffline(
  plant: PlantState,
  baseEnv: EnvironmentSnapshot,
  now = Date.now()
): StepResult {
  const elapsedMs = now - plant.lastUpdatedAt;
  if (elapsedMs < 60_000) {
    return { state: plant, events: [] };
  }
  const species = getSpeciesById(plant.speciesId);
  return simulateOffline(
    plant,
    species,
    plant.lastUpdatedAt,
    now,
    createOfflineEnvEstimator(baseEnv)
  );
}

/**
 * Advances the plant from `lastUpdatedAt` up to `now` using real elapsed minutes.
 * Handles both multi-hour offline gaps (10-min chunks) and live foreground ticks (1+ min).
 */
export function syncPlantLive(
  plant: PlantState,
  currentEnv: EnvironmentSnapshot,
  now = Date.now()
): StepResult {
  if (plant.healthStatus === 'dead') {
    return { state: plant, events: [] };
  }

  const elapsedMs = now - plant.lastUpdatedAt;
  if (elapsedMs < 60_000) {
    return { state: plant, events: [] };
  }

  const species = getSpeciesById(plant.speciesId);
  let current = plant;
  const allEvents = [];

  if (elapsedMs >= 10 * 60_000) {
    const offlineResult = simulateOffline(
      current,
      species,
      current.lastUpdatedAt,
      now,
      createOfflineEnvEstimator(currentEnv)
    );
    current = offlineResult.state;
    allEvents.push(...offlineResult.events);
  }

  const remainingMs = now - current.lastUpdatedAt;
  if (remainingMs >= 60_000 && current.healthStatus !== 'dead') {
    const dtMinutes = remainingMs / 60_000;
    const liveResult = stepSimulation(
      current,
      species,
      { ...currentEnv, timestamp: now, source: 'observed' },
      dtMinutes
    );
    current = liveResult.state;
    allEvents.push(...liveResult.events);
  }

  return { state: current, events: allEvents };
}

export function stepPlantOnce(
  plant: PlantState,
  env: EnvironmentSnapshot,
  dtMinutes = 5
): StepResult {
  const species = getSpeciesById(plant.speciesId);
  return stepSimulation(plant, species, env, dtMinutes);
}

export function careForPlant(
  plant: PlantState,
  action: CareAction,
  now = Date.now()
): StepResult {
  return applyCareAction(plant, action, now);
}
