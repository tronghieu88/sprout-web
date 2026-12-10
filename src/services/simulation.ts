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

export const INITIAL_SOIL_MOISTURE = 75;

/**
 * Sprout-level terrarium physics: evaporates soil moisture over elapsed hours.
 * - Daytime: bright sunlight and warmth accelerate water loss.
 * - Night / Resting cycle: dew retention keeps evaporation minimal and prevents
 *   moisture from dropping below a safe 25% overnight floor so users can sleep.
 */
export function evaporateSoilMoisture(
  currentMoisture: number,
  env: Pick<EnvironmentSnapshot, 'lightLevel' | 'tempLevel' | 'isRestingCycle'>,
  elapsedHours: number
): number {
  if (elapsedHours <= 0) return currentMoisture;

  if (env.isRestingCycle) {
    const nightLoss = (0.08 + (env.tempLevel / 100) * 0.1) * elapsedHours;
    const floor = Math.min(currentMoisture, 25);
    return Math.max(floor, Math.min(100, currentMoisture - nightLoss));
  }

  const sunFactor = (env.lightLevel / 100) * 0.9;
  const heatFactor = (env.tempLevel / 100) * 0.6;
  const hourlyLoss = 0.4 + sunFactor + heatFactor;
  return Math.max(0, Math.min(100, currentMoisture - hourlyLoss * elapsedHours));
}

/**
 * Dry soil prevents roots from absorbing nutrients and stresses the plant.
 */
export function applySoilMoistureToEnv(
  env: EnvironmentSnapshot,
  soilMoisture: number
): EnvironmentSnapshot {
  if (soilMoisture >= 35) return env;
  const uptakeRatio = Math.max(0.05, soilMoisture / 35);
  return {
    ...env,
    nutrients: Math.round(env.nutrients * uptakeRatio),
  };
}

export function createOfflineEnvEstimator(
  baseEnv: EnvironmentSnapshot,
  startMoisture = INITIAL_SOIL_MOISTURE
): (timestamp: number) => EnvironmentSnapshot {
  let lastTs = baseEnv.timestamp;
  let moisture = startMoisture;
  return (timestamp: number): EnvironmentSnapshot => {
    const dtHours = Math.max(0, (timestamp - lastTs) / 3_600_000);
    lastTs = timestamp;
    const hour = new Date(timestamp).getHours();
    const isNight = hour >= 22 || hour < 6;
    const env: EnvironmentSnapshot = {
      ...baseEnv,
      timestamp,
      source: 'estimated',
      lightLevel: isNight ? 10 : baseEnv.lightLevel,
      isRestingCycle: isNight,
    };
    moisture = evaporateSoilMoisture(moisture, env, dtHours);
    return applySoilMoistureToEnv(env, moisture);
  };
}

export function syncPlantOffline(
  plant: PlantState,
  baseEnv: EnvironmentSnapshot,
  now = Date.now(),
  soilMoisture = INITIAL_SOIL_MOISTURE
): StepResult & { soilMoisture: number } {
  const elapsedMs = now - plant.lastUpdatedAt;
  if (elapsedMs < 60_000) {
    return { state: plant, events: [], soilMoisture };
  }
  const species = getSpeciesById(plant.speciesId);
  const res = simulateOffline(
    plant,
    species,
    plant.lastUpdatedAt,
    now,
    createOfflineEnvEstimator({ ...baseEnv, timestamp: plant.lastUpdatedAt }, soilMoisture)
  );
  const nextMoisture = evaporateSoilMoisture(
    soilMoisture,
    baseEnv,
    elapsedMs / 3_600_000
  );
  return { ...res, soilMoisture: nextMoisture };
}

const MAX_SIM_CATCHUP_MS = 720 * 60 * 60 * 1000; // Cap at 30 simulated days per sync

/**
 * Advances the plant using real elapsed wall-clock time multiplied by `timeScale`.
 * Keeps `lastRealSyncAt` separate from virtual `plant.lastUpdatedAt` so speed multipliers
 * never collide with real-world timestamps.
 */
export function syncPlantLive(
  plant: PlantState,
  currentEnv: EnvironmentSnapshot,
  now = Date.now(),
  timeScale = 1,
  lastRealSyncAt = plant.lastUpdatedAt,
  soilMoisture = INITIAL_SOIL_MOISTURE
): StepResult & { soilMoisture: number } {
  if (plant.healthStatus === 'dead') {
    return { state: plant, events: [], soilMoisture };
  }

  const realElapsedMs = Math.max(0, now - lastRealSyncAt);
  const simElapsedMs = Math.min(realElapsedMs * timeScale, MAX_SIM_CATCHUP_MS);
  if (simElapsedMs < 60_000) {
    return { state: plant, events: [], soilMoisture };
  }

  const targetSimTs = plant.lastUpdatedAt + simElapsedMs;
  const species = getSpeciesById(plant.speciesId);
  let current = plant;
  let nextMoisture = soilMoisture;
  const allEvents = [];

  if (simElapsedMs >= 10 * 60_000) {
    const offlineResult = simulateOffline(
      current,
      species,
      current.lastUpdatedAt,
      targetSimTs,
      createOfflineEnvEstimator({ ...currentEnv, timestamp: current.lastUpdatedAt }, nextMoisture)
    );
    current = offlineResult.state;
    allEvents.push(...offlineResult.events);
    nextMoisture = evaporateSoilMoisture(
      nextMoisture,
      currentEnv,
      (current.lastUpdatedAt - plant.lastUpdatedAt) / 3_600_000
    );
  }

  const remainingMs = targetSimTs - current.lastUpdatedAt;
  if (remainingMs >= 60_000 && current.healthStatus !== 'dead') {
    const dtMinutes = remainingMs / 60_000;
    nextMoisture = evaporateSoilMoisture(nextMoisture, currentEnv, dtMinutes / 60);
    const effectiveEnv = applySoilMoistureToEnv(
      { ...currentEnv, timestamp: targetSimTs, source: 'observed' },
      nextMoisture
    );
    const liveResult = stepSimulation(current, species, effectiveEnv, dtMinutes);
    current = liveResult.state;
    allEvents.push(...liveResult.events);
  }

  return { state: current, events: allEvents, soilMoisture: nextMoisture };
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
