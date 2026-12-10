import { create } from 'zustand';
import {
  SUN_MOSS,
  type CareAction,
  type EnvironmentSnapshot,
  type PlantState,
  type SimulationEvent,
} from 'floragen';
import {
  careForPlant,
  createInitialPlant,
  DEFAULT_ENVIRONMENT,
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
        await savePlantState(fresh, now);
        set({ plant: fresh, events: recentEvents, lastRealSyncAt: now, isLoading: false });
        return;
      }

      const now = Date.now();
      const timeScale = useSettingsStore.getState().timeScale;
      const lastReal = record.lastRealSyncAt ?? record.state.lastUpdatedAt;
      const { state: synced, events: offlineEvents } = syncPlantLive(
        record.state,
        get().environment,
        now,
        timeScale,
        lastReal
      );

      if (offlineEvents.length > 0 || synced.lastUpdatedAt !== record.state.lastUpdatedAt) {
        await savePlantState(synced, now);
        await appendEvents(offlineEvents);
      }

      set({
        plant: synced,
        events: [...offlineEvents.slice().reverse(), ...recentEvents].slice(0, 50),
        lastRealSyncAt: now,
        isLoading: false,
      });
    } catch {
      const now = Date.now();
      const fallback = createInitialPlant(SUN_MOSS.id, now);
      set({ plant: fallback, lastRealSyncAt: now, isLoading: false });
    }
  },

  syncOffline: async () => {
    await get().syncLive();
  },

  syncLive: async () => {
    const { plant, environment, lastRealSyncAt } = get();
    if (!plant) return;

    const now = Date.now();
    const timeScale = useSettingsStore.getState().timeScale;
    const { state: synced, events } = syncPlantLive(
      plant,
      environment,
      now,
      timeScale,
      lastRealSyncAt
    );
    if (events.length === 0 && synced.lastUpdatedAt === plant.lastUpdatedAt) {
      return;
    }

    await savePlantState(synced, now);
    await appendEvents(events);
    set((prev) => ({
      plant: synced,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  stepTick: async (dtMinutes = 5) => {
    const { plant, environment } = get();
    if (!plant) return;

    const now = Date.now();
    const currentEnv: EnvironmentSnapshot = {
      ...environment,
      timestamp: plant.lastUpdatedAt + dtMinutes * 60_000,
    };
    const { state: nextPlant, events } = stepPlantOnce(plant, currentEnv, dtMinutes);

    await savePlantState(nextPlant, now);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      environment: currentEnv,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  fastForwardHours: async (hours: number) => {
    const { plant, environment } = get();
    if (!plant || hours <= 0) return;

    const now = Date.now();
    const targetTimestamp = plant.lastUpdatedAt + hours * 60 * 60 * 1000;
    const { state: nextPlant, events } = syncPlantOffline(
      plant,
      environment,
      targetTimestamp
    );

    await savePlantState(nextPlant, now);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      lastRealSyncAt: now,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  applyCare: async (action: CareAction) => {
    const { plant, lastRealSyncAt } = get();
    if (!plant) return;

    const { state: nextPlant, events } = careForPlant(plant, action, plant.lastUpdatedAt);
    await savePlantState(nextPlant, lastRealSyncAt);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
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
    await savePlantState(fresh, now);
    set({ plant: fresh, events: [], lastRealSyncAt: now });
  },
}));
