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
  loadPlantState,
  loadRecentEvents,
  savePlantState,
} from '@/services/storage';

interface PlantStoreState {
  plant: PlantState | null;
  events: SimulationEvent[];
  environment: EnvironmentSnapshot;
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
  isLoading: true,

  initOrRestore: async () => {
    set({ isLoading: true });
    try {
      const saved = await loadPlantState();
      const recentEvents = await loadRecentEvents(50);

      if (!saved) {
        const fresh = createInitialPlant(SUN_MOSS.id);
        await savePlantState(fresh);
        set({ plant: fresh, events: recentEvents, isLoading: false });
        return;
      }

      const { state: synced, events: offlineEvents } = syncPlantOffline(
        saved,
        get().environment
      );

      if (offlineEvents.length > 0 || synced.lastUpdatedAt !== saved.lastUpdatedAt) {
        await savePlantState(synced);
        await appendEvents(offlineEvents);
      }

      set({
        plant: synced,
        events: [...offlineEvents.slice().reverse(), ...recentEvents].slice(0, 50),
        isLoading: false,
      });
    } catch {
      const fallback = createInitialPlant(SUN_MOSS.id);
      set({ plant: fallback, isLoading: false });
    }
  },

  syncOffline: async () => {
    const { plant, environment } = get();
    if (!plant) return;

    const { state: synced, events } = syncPlantOffline(plant, environment);
    if (events.length === 0 && synced.lastUpdatedAt === plant.lastUpdatedAt) {
      return;
    }

    await savePlantState(synced);
    await appendEvents(events);
    set((prev) => ({
      plant: synced,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  syncLive: async () => {
    const { plant, environment } = get();
    if (!plant) return;

    const { state: synced, events } = syncPlantLive(plant, environment);
    if (events.length === 0 && synced.lastUpdatedAt === plant.lastUpdatedAt) {
      return;
    }

    await savePlantState(synced);
    await appendEvents(events);
    set((prev) => ({
      plant: synced,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  stepTick: async (dtMinutes = 5) => {
    const { plant, environment } = get();
    if (!plant) return;

    const currentEnv: EnvironmentSnapshot = {
      ...environment,
      timestamp: Date.now(),
    };
    const { state: nextPlant, events } = stepPlantOnce(plant, currentEnv, dtMinutes);

    await savePlantState(nextPlant);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      environment: currentEnv,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  fastForwardHours: async (hours: number) => {
    const { plant, environment } = get();
    if (!plant || hours <= 0) return;

    const targetTimestamp = plant.lastUpdatedAt + hours * 60 * 60 * 1000;
    const { state: nextPlant, events } = syncPlantOffline(
      plant,
      environment,
      targetTimestamp
    );

    await savePlantState(nextPlant);
    await appendEvents(events);
    set((prev) => ({
      plant: nextPlant,
      events: [...events.slice().reverse(), ...prev.events].slice(0, 50),
    }));
  },

  applyCare: async (action: CareAction) => {
    const { plant } = get();
    if (!plant) return;

    const { state: nextPlant, events } = careForPlant(plant, action);
    await savePlantState(nextPlant);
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
    const fresh = createInitialPlant(speciesId);
    await savePlantState(fresh);
    set({ plant: fresh, events: [] });
  },
}));
