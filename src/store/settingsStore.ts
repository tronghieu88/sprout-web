import { create } from 'zustand';

export type PotStyle = 'terracotta' | 'ceramic-white' | 'slate-stone';
export type EnvControlMode = 'auto' | 'manual';

interface SettingsState {
  potStyle: PotStyle;
  envMode: EnvControlMode;
  setPotStyle: (style: PotStyle) => void;
  setEnvMode: (mode: EnvControlMode) => void;
}

const STORAGE_KEY = 'sprout-web-settings-v1';

interface PersistedSettings {
  potStyle?: PotStyle;
  envMode?: EnvControlMode;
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

  setPotStyle: (potStyle) => {
    set({ potStyle });
    saveSettings({ potStyle, envMode: get().envMode });
  },

  setEnvMode: (envMode) => {
    set({ envMode });
    saveSettings({ potStyle: get().potStyle, envMode });
  },
}));
