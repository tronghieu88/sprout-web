import { create } from 'zustand';
import {
  SUN_MOSS,
  type CareAction,
  type EnvironmentSnapshot,
  type PlantState,
  type SimulationEvent,
} from 'floragen';
import {
  applySoilMoistureToEnv,
  careForPlant,
  createInitialPlant,
  DEFAULT_ENVIRONMENT,
  evaporateSoilMoisture,
  INITIAL_SOIL_MOISTURE,
  stepPlantOnce,
  syncPlantLive,
  syncPlantOffline,
} from '@/services/simulation';
import {
  appendEvents,
  clearTerrariumData,
  loadPlantRecord,
  loadRecentEvents,
  savePlantState,
} from '@/services/storage';
import {
  applyWeatherToEnvironment,
  fetchLocalLiveWeather,
  getAutoWeatherForTimestamp,
  type WeatherType,
} from '@/services/weather';
import { useSettingsStore } from '@/store/settingsStore';

interface PlantStoreState {
  plant: PlantState | null;
  soilMoisture: number;
  weather: WeatherType;
  isFetchingWeather: boolean;
  liveWeatherError: string | null;
  events: SimulationEvent[];
  environment: EnvironmentSnapshot;
  lastRealSyncAt: number;
  isLoading: boolean;
  initOrRestore: () => Promise<void>;
  syncOffline: () => Promise<void>;
  syncLive: () => Promise<void>;
  refreshWeather: () => Promise<void>;
  stepTick: (dtMinutes?: number) => Promise<void>;
  fastForwardHours: (hours: number) => Promise<void>;
  applyCare: (action: CareAction) => Promise<void>;
  updateEnvironment: (partial: Partial<EnvironmentSnapshot>) => void;
  resetPlant: (speciesId?: string) => Promise<void>;
}

function getActiveWeatherOverride(currentWeather: WeatherType): WeatherType | null {
  const { weatherMode, manualWeather } = useSettingsStore.getState();
  if (weatherMode === 'manual') return manualWeather;
  if (weatherMode === 'live') return currentWeather;
  return null;
}

export const usePlantStore = create<PlantStoreState>((set, get) => {
  const syncWithScale = async (scale: number) => {
    const { plant, environment, lastRealSyncAt, soilMoisture, weather } = get();
    if (!plant) return;

    const now = Date.now();
    const { dayMode, weatherMode, envMode } = useSettingsStore.getState();
    const weatherOverride = getActiveWeatherOverride(weather);
    const {
      state: synced,
      events,
      soilMoisture: nextMoisture,
      weather: nextWeather,
    } = syncPlantLive(
      plant,
      environment,
      now,
      scale,
      lastRealSyncAt,
      soilMoisture,
      weatherOverride,
      dayMode,
      weatherMode === 'live',
      envMode
    );

    if (
      events.length === 0 &&
      synced.lastUpdatedAt === plant.lastUpdatedAt &&
      nextMoisture === soilMoisture &&
      nextWeather === weather
    ) {
      return;
    }

    await savePlantState(synced, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: synced,
      soilMoisture: nextMoisture,
      weather: nextWeather,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  };

  return {
  plant: null,
  soilMoisture: INITIAL_SOIL_MOISTURE,
  weather: 'sunny',
  isFetchingWeather: false,
  liveWeatherError: null,
  events: [],
  environment: { ...DEFAULT_ENVIRONMENT },
  lastRealSyncAt: Date.now(),
  isLoading: true,

  initOrRestore: async () => {
    set({ isLoading: true });
    try {
      const record = await loadPlantRecord();
      const recentEvents = await loadRecentEvents(50);

      if (!record) {
        const now = Date.now();
        const fresh = createInitialPlant(SUN_MOSS.id, now);
        const initialWeather =
          getActiveWeatherOverride(get().weather) ??
          getAutoWeatherForTimestamp(now, fresh.personality.seed);
        await savePlantState(fresh, now, INITIAL_SOIL_MOISTURE);
        set({
          plant: fresh,
          soilMoisture: INITIAL_SOIL_MOISTURE,
          weather: initialWeather,
          events: recentEvents,
          lastRealSyncAt: now,
          isLoading: false,
        });
        return;
      }

      const now = Date.now();
      const { timeScale, dayMode, weatherMode, envMode } = useSettingsStore.getState();
      const lastReal = record.lastRealSyncAt ?? record.state.lastUpdatedAt;
      const savedMoisture = record.soilMoisture ?? INITIAL_SOIL_MOISTURE;
      const weatherOverride = getActiveWeatherOverride(get().weather);

      const {
        state: synced,
        events: offlineEvents,
        soilMoisture: nextMoisture,
        weather: nextWeather,
      } = syncPlantLive(
        record.state,
        get().environment,
        now,
        timeScale,
        lastReal,
        savedMoisture,
        weatherOverride,
        dayMode,
        weatherMode === 'live',
        envMode
      );

      if (
        offlineEvents.length > 0 ||
        synced.lastUpdatedAt !== record.state.lastUpdatedAt ||
        nextMoisture !== savedMoisture
      ) {
        await savePlantState(synced, now, nextMoisture);
        await appendEvents(offlineEvents);
      }

      set({
        plant: synced,
        soilMoisture: nextMoisture,
        weather: nextWeather,
        events: [...offlineEvents.slice().reverse(), ...recentEvents].slice(0, 50),
        lastRealSyncAt: now,
        isLoading: false,
      });
    } catch {
      const now = Date.now();
      const fallback = createInitialPlant(SUN_MOSS.id, now);
      set({
        plant: fallback,
        soilMoisture: INITIAL_SOIL_MOISTURE,
        weather: 'sunny',
        lastRealSyncAt: now,
        isLoading: false,
      });
    }
  },

  syncOffline: async () => {
    await syncWithScale(useSettingsStore.getState().timeScale);
  },

  syncLive: async () => {
    await syncWithScale(useSettingsStore.getState().timeScale);
  },

  refreshWeather: async () => {
    const { weatherMode, manualWeather } = useSettingsStore.getState();
    const { plant } = get();

    if (weatherMode === 'manual') {
      set({ weather: manualWeather, liveWeatherError: null });
      return;
    }

    if (weatherMode === 'auto') {
      const ts = plant?.lastUpdatedAt ?? Date.now();
      const seed = plant?.personality.seed ?? 42;
      set({
        weather: getAutoWeatherForTimestamp(ts, seed),
        liveWeatherError: null,
      });
      return;
    }

    set({ isFetchingWeather: true, liveWeatherError: null });
    try {
      const result = await fetchLocalLiveWeather();
      set((prev) => ({
        weather: result.weather,
        isFetchingWeather: false,
        liveWeatherError: null,
        environment:
          typeof result.tempLevel === 'number'
            ? { ...prev.environment, tempLevel: result.tempLevel, timestamp: Date.now() }
            : prev.environment,
      }));
    } catch (err) {
      useSettingsStore.getState().setWeatherMode('auto');
      const ts = plant?.lastUpdatedAt ?? Date.now();
      const seed = plant?.personality.seed ?? 42;
      set({
        weather: getAutoWeatherForTimestamp(ts, seed),
        isFetchingWeather: false,
        liveWeatherError:
          err instanceof Error ? err.message : 'Không lấy được thời tiết thực tế.',
      });
    }
  },

  stepTick: async (dtMinutes = 5) => {
    const { plant, environment, soilMoisture, weather } = get();
    if (!plant) return;

    const now = Date.now();
    const activeWeather =
      getActiveWeatherOverride(weather) ??
      getAutoWeatherForTimestamp(
        plant.lastUpdatedAt + dtMinutes * 60_000,
        plant.personality.seed
      );
    const isLiveWeather = useSettingsStore.getState().weatherMode === 'live';
    const weatherEnv = applyWeatherToEnvironment(
      {
        ...environment,
        timestamp: plant.lastUpdatedAt + dtMinutes * 60_000,
      },
      activeWeather,
      isLiveWeather
    );
    const nextMoisture = evaporateSoilMoisture(
      soilMoisture,
      weatherEnv,
      dtMinutes / 60,
      activeWeather
    );
    const effectiveEnv = applySoilMoistureToEnv(weatherEnv, nextMoisture);
    const { state: nextPlant, events } = stepPlantOnce(plant, effectiveEnv, dtMinutes);

    await savePlantState(nextPlant, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      soilMoisture: nextMoisture,
      weather: activeWeather,
      environment: effectiveEnv,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  fastForwardHours: async (hours: number) => {
    const { plant, environment, soilMoisture, weather } = get();
    if (!plant || hours <= 0) return;

    const now = Date.now();
    const targetTimestamp = plant.lastUpdatedAt + hours * 60 * 60 * 1000;
    const { dayMode, weatherMode, envMode } = useSettingsStore.getState();
    const weatherOverride = getActiveWeatherOverride(weather);
    const {
      state: nextPlant,
      events,
      soilMoisture: nextMoisture,
      weather: nextWeather,
    } = syncPlantOffline(
      plant,
      environment,
      targetTimestamp,
      soilMoisture,
      weatherOverride,
      dayMode,
      weatherMode === 'live',
      envMode
    );

    await savePlantState(nextPlant, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      soilMoisture: nextMoisture,
      weather: nextWeather,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  applyCare: async (action: CareAction) => {
    const { plant, lastRealSyncAt, soilMoisture } = get();
    if (!plant) return;

    const nextMoisture =
      action === 'water' ? Math.min(100, soilMoisture + 40) : soilMoisture;
    const { state: nextPlant, events } = careForPlant(plant, action, plant.lastUpdatedAt);
    await savePlantState(nextPlant, lastRealSyncAt, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      soilMoisture: nextMoisture,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  updateEnvironment: (partial) => {
    set((prev) => ({
      environment: {
        ...prev.environment,
        ...partial,
        timestamp: Date.now(),
      },
    }));
  },

  resetPlant: async (speciesId = SUN_MOSS.id) => {
    await clearTerrariumData();
    const now = Date.now();
    const fresh = createInitialPlant(speciesId, now);
    const initialWeather =
      getActiveWeatherOverride(get().weather) ??
      getAutoWeatherForTimestamp(now, fresh.personality.seed);
    await savePlantState(fresh, now, INITIAL_SOIL_MOISTURE);
    set({
      plant: fresh,
      soilMoisture: INITIAL_SOIL_MOISTURE,
      weather: initialWeather,
      events: [],
      lastRealSyncAt: now,
    });
  },
};
});
