import type { EnvironmentSnapshot } from 'floragen';

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export interface AtmosphereState {
  hourFloat: number;
  timeOfDay: TimeOfDay;
  /** Sun ray angle in degrees: negative = morning (left), 0 = noon, positive = afternoon (right). */
  sunAngleDeg: number;
  /** Horizontal cast-shadow offset in SVG px (opposite to sun direction). */
  shadowOffsetX: number;
  /** Derived natural light level (0 - 100). */
  naturalLightLevel: number;
  /** Derived diurnal ambient temperature level (0 - 100, ~40 at night -> ~64 at afternoon). */
  naturalTempLevel: number;
  isNight: boolean;
}

/**
 * Derives solar angle, shadow shift, time-of-day phase, and natural light
 * from a local hour in [0, 24).
 */
export function computeAtmosphere(hourFloat: number): AtmosphereState {
  const h = ((hourFloat % 24) + 24) % 24;

  let timeOfDay: TimeOfDay;
  if (h >= 5.5 && h < 8) timeOfDay = 'dawn';
  else if (h >= 8 && h < 17) timeOfDay = 'day';
  else if (h >= 17 && h < 19.5) timeOfDay = 'dusk';
  else timeOfDay = 'night';

  const isNight = timeOfDay === 'night';

  // Solar arc across 06:00 -> 18:00 (normalized -1 -> +1)
  const dayFraction = Math.max(-1, Math.min(1, (h - 12) / 6));
  const sunAngleDeg = isNight ? 0 : dayFraction * 34;
  // Shadow falls opposite the sun
  const shadowOffsetX = isNight ? 4 : -dayFraction * 22;

  // Smooth bell curve for daylight intensity (peaks around noon at ~92, ~8 at night)
  let naturalLightLevel = 8;
  if (h >= 5.5 && h <= 19.5) {
    const phase = ((h - 5.5) / 14) * Math.PI;
    naturalLightLevel = Math.round(10 + Math.sin(phase) * 84);
  }

  // Diurnal temperature curve (coolest ~04:30 at 40 = 22°C, warmest ~14:30 at 64 = 29.2°C)
  const tempPhase = ((h - 4.5) / 24) * 2 * Math.PI;
  const naturalTempLevel = Math.round(52 - Math.cos(tempPhase) * 12);

  return {
    hourFloat: h,
    timeOfDay,
    sunAngleDeg,
    shadowOffsetX,
    naturalLightLevel,
    naturalTempLevel,
    isNight,
  };
}

export function getCurrentLocalHourFloat(now = new Date()): number {
  return now.getHours() + now.getMinutes() / 60;
}

export interface BrowserSensorSample {
  atmosphere: AtmosphereState;
  activityLevel: number;
  prefersDark: boolean;
  isPageVisible: boolean;
}

/**
 * Lightweight browser activity & clock observer.
 * Tracks pointer/keyboard/scroll activity without requiring any special browser permissions.
 */
export function startBrowserEnvObserver(
  onSample: (sample: BrowserSensorSample) => void,
  intervalMs = 5000
): () => void {
  let recentInteractions = 0;
  let smoothedActivity = 35;

  const bump = () => {
    recentInteractions = Math.min(recentInteractions + 1, 60);
  };

  const emit = () => {
    const isPageVisible = document.visibilityState === 'visible';
    const rawActivity = isPageVisible
      ? Math.max(35, Math.min(100, Math.round((recentInteractions / 18) * 100)))
      : 20;
    recentInteractions = 0;

    smoothedActivity = Math.round(smoothedActivity * 0.65 + rawActivity * 0.35);

    const atmosphere = computeAtmosphere(getCurrentLocalHourFloat());
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    onSample({
      atmosphere,
      activityLevel: smoothedActivity,
      prefersDark,
      isPageVisible,
    });
  };

  window.addEventListener('pointerdown', bump, { passive: true });
  window.addEventListener('keydown', bump, { passive: true });
  window.addEventListener('scroll', bump, { passive: true });
  document.addEventListener('visibilitychange', emit);

  emit();
  const timer = window.setInterval(emit, intervalMs);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener('pointerdown', bump);
    window.removeEventListener('keydown', bump);
    window.removeEventListener('scroll', bump);
    document.removeEventListener('visibilitychange', emit);
  };
}

export function sampleToEnvironmentSnapshot(
  sample: BrowserSensorSample,
  prev: EnvironmentSnapshot,
  includeDiurnalTemp = true
): EnvironmentSnapshot {
  const isRestingCycle = sample.atmosphere.isNight || !sample.isPageVisible;
  return {
    ...prev,
    timestamp: Date.now(),
    source: 'observed',
    lightLevel: sample.atmosphere.naturalLightLevel,
    tempLevel: includeDiurnalTemp
      ? sample.atmosphere.naturalTempLevel
      : prev.tempLevel,
    activityLevel: sample.activityLevel,
    isRestingCycle,
  };
}
