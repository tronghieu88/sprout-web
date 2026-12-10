import { create } from 'zustand';
import type { WeatherMode, WeatherType } from '@/services/weather';

export type PotStyle = 'terracotta' | 'ceramic-white' | 'slate-stone';
export type EnvControlMode = 'auto' | 'manual';
export type TimeScale = 1 | 10 | 60 | 360;
export type DayPeriodMode = 'auto' | 'day' | 'night';

interface SettingsState {
  potStyle: PotStyle;
  envMode: EnvControlMode;
  timeScale: TimeScale;
  weatherMode: WeatherMode;
  manualWeather: WeatherType;
  dayMode: DayPeriodMode;
  setPotStyle: (style: PotStyle) => void;
  setEnvMode: (mode: EnvControlMode) => void;
  setTimeScale: (scale: TimeScale) => void;
  setWeatherMode: (mode: WeatherMode) => void;
  setManualWeather: (weather: WeatherType) => void;
  setDayMode: (mode: DayPeriodMode) => void;
}

const STORAGE_KEY = 'sprout-web-settings-v1';

interface PersistedSettings {
  potStyle?: PotStyle;
  envMode?: EnvControlMode;
  timeScale?: TimeScale;
  weatherMode?: WeatherMode;
  manualWeather?: WeatherType;
  dayMode?: DayPeriodMode;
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

function snapshot(state: SettingsState): PersistedSettings {
  return {
    potStyle: state.potStyle,
    envMode: state.envMode,
    timeScale: state.timeScale,
    weatherMode: state.weatherMode,
    manualWeather: state.manualWeather,
    dayMode: state.dayMode,
  };
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  potStyle: initial.potStyle ?? 'terracotta',
  envMode: initial.envMode ?? 'auto',
  timeScale: initial.timeScale ?? 1,
  weatherMode: initial.weatherMode ?? 'auto',
  manualWeather: initial.manualWeather ?? 'sunny',
  dayMode: initial.dayMode ?? 'auto',

  setPotStyle: (potStyle) => {
    set({ potStyle });
    saveSettings({ ...snapshot(get()), potStyle });
  },

  setEnvMode: (envMode) => {
    set({ envMode });
    saveSettings({ ...snapshot(get()), envMode });
  },

  setTimeScale: (timeScale) => {
    set({ timeScale });
    saveSettings({ ...snapshot(get()), timeScale });
  },

  setWeatherMode: (weatherMode) => {
    set({ weatherMode });
    saveSettings({ ...snapshot(get()), weatherMode });
  },

  setManualWeather: (manualWeather) => {
    set({ manualWeather });
    saveSettings({ ...snapshot(get()), manualWeather });
  },

  setDayMode: (dayMode) => {
    set({ dayMode });
    saveSettings({ ...snapshot(get()), dayMode });
  },
}));
