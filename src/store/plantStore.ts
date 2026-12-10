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
import { useSettingsStore } from '@/store/settingsStore';

interface PlantStoreState {
  plant: PlantState | null;
  soilMoisture: number;
  events: SimulationEvent[];
  environment: EnvironmentSnapshot;
  lastRealSyncAt: number;
  isLoading: boolean;
  initOrRestore: () => Promise<void>;
  syncOffline: () => Promise<void>;
  syncLive: () => Promise<void>;
  stepTick: (dtMinutes?: number) => Promise<void>;
  fastForwardHours: (hours: number) => Promise<void>;
  applyCare: (action: CareAction) => Promise<void>;
  updateEnvironment: (partial: Partial<EnvironmentSnapshot>) => void;
  resetPlant: (speciesId?: string) => Promise<void>;
}

export const usePlantStore = create<PlantStoreState>((set, get) => ({
  plant: null,
  soilMoisture: INITIAL_SOIL_MOISTURE,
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
        await savePlantState(fresh, now, INITIAL_SOIL_MOISTURE);
        set({
          plant: fresh,
          soilMoisture: INITIAL_SOIL_MOISTURE,
          events: recentEvents,
          lastRealSyncAt: now,
          isLoading: false,
        });
        return;
      }

      const now = Date.now();
      const timeScale = useSettingsStore.getState().timeScale;
      const lastReal = record.lastRealSyncAt ?? record.state.lastUpdatedAt;
      const savedMoisture = record.soilMoisture ?? INITIAL_SOIL_MOISTURE;
      const {
        state: synced,
        events: offlineEvents,
        soilMoisture: nextMoisture,
      } = syncPlantLive(record.state, get().environment, now, timeScale, lastReal, savedMoisture);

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
        lastRealSyncAt: now,
        isLoading: false,
      });
    }
  },

  syncOffline: async () => {
    await get().syncLive();
  },

  syncLive: async () => {
    const { plant, environment, lastRealSyncAt, soilMoisture } = get();
    if (!plant) return;

    const now = Date.now();
    const timeScale = useSettingsStore.getState().timeScale;
    const {
      state: synced,
      events,
      soilMoisture: nextMoisture,
    } = syncPlantLive(plant, environment, now, timeScale, lastRealSyncAt, soilMoisture);
    if (
      events.length === 0 &&
      synced.lastUpdatedAt === plant.lastUpdatedAt &&
      nextMoisture === soilMoisture
    ) {
      return;
    }

    await savePlantState(synced, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: synced,
      soilMoisture: nextMoisture,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  stepTick: async (dtMinutes = 5) => {
    const { plant, environment, soilMoisture } = get();
    if (!plant) return;

    const now = Date.now();
    const nextMoisture = evaporateSoilMoisture(soilMoisture, environment, dtMinutes / 60);
    const effectiveEnv = applySoilMoistureToEnv(
      {
        ...environment,
        timestamp: plant.lastUpdatedAt + dtMinutes * 60_000,
      },
      nextMoisture
    );
    const { state: nextPlant, events } = stepPlantOnce(plant, effectiveEnv, dtMinutes);

    await savePlantState(nextPlant, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      soilMoisture: nextMoisture,
      environment: effectiveEnv,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  fastForwardHours: async (hours: number) => {
    const { plant, environment, soilMoisture } = get();
    if (!plant || hours <= 0) return;

    const now = Date.now();
    const targetTimestamp = plant.lastUpdatedAt + hours * 60 * 60 * 1000;
    const {
      state: nextPlant,
      events,
      soilMoisture: nextMoisture,
    } = syncPlantOffline(plant, environment, targetTimestamp, soilMoisture);

    await savePlantState(nextPlant, now, nextMoisture);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      soilMoisture: nextMoisture,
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
    await savePlantState(fresh, now, INITIAL_SOIL_MOISTURE);
    set({
      plant: fresh,
      soilMoisture: INITIAL_SOIL_MOISTURE,
      events: [],
      lastRealSyncAt: now,
    });
  },
}));
