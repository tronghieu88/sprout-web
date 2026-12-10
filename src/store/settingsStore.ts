import { create } from 'zustand';

export type PotStyle = 'terracotta' | 'ceramic-white' | 'slate-stone';
export type EnvControlMode = 'auto' | 'manual';
export type TimeScale = 1 | 10 | 60 | 360;

interface SettingsState {
  potStyle: PotStyle;
  envMode: EnvControlMode;
  timeScale: TimeScale;
  setPotStyle: (style: PotStyle) => void;
  setEnvMode: (mode: EnvControlMode) => void;
  setTimeScale: (scale: TimeScale) => void;
}

const STORAGE_KEY = 'sprout-web-settings-v1';

interface PersistedSettings {
  potStyle?: PotStyle;
  envMode?: EnvControlMode;
  timeScale?: TimeScale;
}

function loadSettings(): PersistedSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedSettings;
  } catch {
    return {};
  }
}

function saveSettings(next: PersistedSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const initial = typeof window !== 'undefined' ? loadSettings() : {};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  potStyle: initial.potStyle ?? 'terracotta',
  envMode: initial.envMode ?? 'auto',
  timeScale: initial.timeScale ?? 1,

  setPotStyle: (potStyle) => {
    set({ potStyle });
    saveSettings({
      potStyle,
      envMode: get().envMode,
      timeScale: get().timeScale,
    });
  },

  setEnvMode: (envMode) => {
    set({ envMode });
    saveSettings({
      potStyle: get().potStyle,
      envMode,
      timeScale: get().timeScale,
    });
  },

  setTimeScale: (timeScale) => {
    set({ timeScale });
    saveSettings({
      potStyle: get().potStyle,
      envMode: get().envMode,
      timeScale,
    });
  },
}));
