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
import {
  WEATHER_PROFILES,
  applyWeatherToEnvironment,
  getAutoWeatherForTimestamp,
  type WeatherType,
} from '@/services/weather';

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
 * Sprout-level terrarium physics: updates soil moisture over elapsed hours
 * accounting for sunlight, warmth, overnight dew retention, and rain hydration.
 */
export function evaporateSoilMoisture(
  currentMoisture: number,
  env: Pick<EnvironmentSnapshot, 'lightLevel' | 'tempLevel' | 'isRestingCycle'>,
  elapsedHours: number,
  weather: WeatherType = 'sunny'
): number {
  if (elapsedHours <= 0) return currentMoisture;

  const profile = WEATHER_PROFILES[weather];
  if (profile.rainMoisturePerHour > 0) {
    return Math.min(100, currentMoisture + profile.rainMoisturePerHour * elapsedHours);
  }

  if (env.isRestingCycle) {
    const nightLoss =
      (0.08 + (env.tempLevel / 100) * 0.1) * profile.evapMultiplier * elapsedHours;
    const floor = Math.min(currentMoisture, 25);
    return Math.max(floor, Math.min(100, currentMoisture - nightLoss));
  }

  const sunFactor = (env.lightLevel / 100) * 0.5;
  const heatFactor = (env.tempLevel / 100) * 0.35;
  const hourlyLoss = (0.25 + sunFactor + heatFactor) * profile.evapMultiplier;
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
  startMoisture = INITIAL_SOIL_MOISTURE,
  seed = 42,
  weatherOverride: WeatherType | null = null,
  dayMode: 'auto' | 'day' | 'night' = 'auto',
  skipTempOffset = false
): {
  estimator: (timestamp: number) => EnvironmentSnapshot;
  getLastMoisture: () => number;
  getLastWeather: () => WeatherType;
} {
  let lastTs = baseEnv.timestamp;
  let moisture = startMoisture;
  let lastWeather: WeatherType =
    weatherOverride ?? getAutoWeatherForTimestamp(baseEnv.timestamp, seed);

  const estimator = (timestamp: number): EnvironmentSnapshot => {
    const dtHours = Math.max(0, (timestamp - lastTs) / 3_600_000);
    lastTs = timestamp;
    const hour = new Date(timestamp).getHours();
    const isNight =
      dayMode === 'night' ? true : dayMode === 'day' ? false : hour >= 22 || hour < 6;
    const weather = weatherOverride ?? getAutoWeatherForTimestamp(timestamp, seed);
    lastWeather = weather;

    const baseStepEnv: EnvironmentSnapshot = {
      ...baseEnv,
      timestamp,
      source: 'estimated',
      lightLevel: isNight ? 10 : dayMode === 'day' ? 88 : baseEnv.lightLevel,
      isRestingCycle: isNight,
    };
    const weatherEnv = applyWeatherToEnvironment(baseStepEnv, weather, skipTempOffset);
    moisture = evaporateSoilMoisture(moisture, weatherEnv, dtHours, weather);
    return applySoilMoistureToEnv(weatherEnv, moisture);
  };

  return {
    estimator,
    getLastMoisture: () => moisture,
    getLastWeather: () => lastWeather,
  };
}

export function syncPlantOffline(
  plant: PlantState,
  baseEnv: EnvironmentSnapshot,
  now = Date.now(),
  soilMoisture = INITIAL_SOIL_MOISTURE,
  weatherOverride: WeatherType | null = null,
  dayMode: 'auto' | 'day' | 'night' = 'auto',
  skipTempOffset = false
): StepResult & { soilMoisture: number; weather: WeatherType } {
  const currentWeather =
    weatherOverride ?? getAutoWeatherForTimestamp(now, plant.personality.seed);
  const elapsedMs = now - plant.lastUpdatedAt;
  if (elapsedMs < 60_000) {
    return { state: plant, events: [], soilMoisture, weather: currentWeather };
  }
  const species = getSpeciesById(plant.speciesId);
  const tracker = createOfflineEnvEstimator(
    { ...baseEnv, timestamp: plant.lastUpdatedAt },
    soilMoisture,
    plant.personality.seed,
    weatherOverride,
    dayMode,
    skipTempOffset
  );
  const res = simulateOffline(
    plant,
    species,
    plant.lastUpdatedAt,
    now,
    tracker.estimator
  );
  return {
    ...res,
    soilMoisture: tracker.getLastMoisture(),
    weather: tracker.getLastWeather(),
  };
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
  soilMoisture = INITIAL_SOIL_MOISTURE,
  weatherOverride: WeatherType | null = null,
  dayMode: 'auto' | 'day' | 'night' = 'auto',
  skipTempOffset = false
): StepResult & { soilMoisture: number; weather: WeatherType } {
  const activeWeather =
    weatherOverride ??
    getAutoWeatherForTimestamp(plant.lastUpdatedAt, plant.personality.seed);

  if (plant.healthStatus === 'dead') {
    return { state: plant, events: [], soilMoisture, weather: activeWeather };
  }

  const realElapsedMs = Math.max(0, now - lastRealSyncAt);
  const simElapsedMs = Math.min(realElapsedMs * timeScale, MAX_SIM_CATCHUP_MS);
  if (simElapsedMs < 60_000) {
    return { state: plant, events: [], soilMoisture, weather: activeWeather };
  }

  const targetSimTs = plant.lastUpdatedAt + simElapsedMs;
  const species = getSpeciesById(plant.speciesId);
  let current = plant;
  let nextMoisture = soilMoisture;
  let nextWeather =
    weatherOverride ?? getAutoWeatherForTimestamp(targetSimTs, plant.personality.seed);
  const allEvents = [];

  if (simElapsedMs >= 10 * 60_000) {
    const tracker = createOfflineEnvEstimator(
      { ...currentEnv, timestamp: current.lastUpdatedAt },
      nextMoisture,
      plant.personality.seed,
      weatherOverride,
      dayMode,
      skipTempOffset
    );
    const offlineResult = simulateOffline(
      current,
      species,
      current.lastUpdatedAt,
      targetSimTs,
      tracker.estimator
    );
    current = offlineResult.state;
    allEvents.push(...offlineResult.events);
    nextMoisture = tracker.getLastMoisture();
    nextWeather = tracker.getLastWeather();
  }

  const remainingMs = targetSimTs - current.lastUpdatedAt;
  if (remainingMs >= 60_000 && current.healthStatus !== 'dead') {
    const dtMinutes = remainingMs / 60_000;
    nextWeather =
      weatherOverride ?? getAutoWeatherForTimestamp(targetSimTs, plant.personality.seed);
    const weatherEnv = applyWeatherToEnvironment(
      { ...currentEnv, timestamp: targetSimTs, source: 'observed' },
      nextWeather,
      skipTempOffset
    );
    nextMoisture = evaporateSoilMoisture(
      nextMoisture,
      weatherEnv,
      dtMinutes / 60,
      nextWeather
    );
    const effectiveEnv = applySoilMoistureToEnv(weatherEnv, nextMoisture);
    const liveResult = stepSimulation(current, species, effectiveEnv, dtMinutes);
    current = liveResult.state;
    allEvents.push(...liveResult.events);
  }

  return {
    state: current,
    events: allEvents,
    soilMoisture: nextMoisture,
    weather: nextWeather,
  };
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
