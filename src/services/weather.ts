import type { EnvironmentSnapshot } from 'floragen';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'breezy';
export type WeatherMode = 'auto' | 'manual' | 'live';

export interface WeatherProfile {
  type: WeatherType;
  label: string;
  lightMultiplier: number;
  tempOffset: number;
  evapMultiplier: number;
  rainMoisturePerHour: number;
}

export const WEATHER_PROFILES: Record<WeatherType, WeatherProfile> = {
  sunny: {
    type: 'sunny',
    label: 'Nắng',
    lightMultiplier: 1.0,
    tempOffset: 4,
    evapMultiplier: 1.15,
    rainMoisturePerHour: 0,
  },
  cloudy: {
    type: 'cloudy',
    label: 'Nhiều mây',
    lightMultiplier: 0.62,
    tempOffset: -4,
    evapMultiplier: 0.6,
    rainMoisturePerHour: 0,
  },
  rainy: {
    type: 'rainy',
    label: 'Mưa',
    lightMultiplier: 0.42,
    tempOffset: -8,
    evapMultiplier: 0,
    rainMoisturePerHour: 9,
  },
  breezy: {
    type: 'breezy',
    label: 'Gió nhẹ',
    lightMultiplier: 0.86,
    tempOffset: -3,
    evapMultiplier: 1.05,
    rainMoisturePerHour: 0,
  },
};

/**
 * Deterministic 4-hour weather cycle based on timestamp and plant seed.
 */
export function getAutoWeatherForTimestamp(timestamp: number, seed = 42): WeatherType {
  const block = Math.floor(timestamp / (4 * 3_600_000));
  const hash = Math.abs(Math.sin(block * 12.9898 + seed * 78.233) * 43758.5453) % 1;

  if (hash < 0.45) return 'sunny';
  if (hash < 0.7) return 'cloudy';
  if (hash < 0.86) return 'breezy';
  return 'rainy';
}

export function applyWeatherToEnvironment(
  env: EnvironmentSnapshot,
  weather: WeatherType,
  skipTempOffset = false
): EnvironmentSnapshot {
  const profile = WEATHER_PROFILES[weather];
  const effectiveTempOffset = skipTempOffset
    ? 0
    : weather === 'sunny' && env.isRestingCycle
      ? 0
      : profile.tempOffset;
  return {
    ...env,
    lightLevel: Math.max(0, Math.min(100, Math.round(env.lightLevel * profile.lightMultiplier))),
    tempLevel: Math.max(0, Math.min(100, Math.round(env.tempLevel + effectiveTempOffset))),
  };
}

function mapWmoCodeToWeather(code: number, windSpeedKmh: number): WeatherType {
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99)
  ) {
    return 'rainy';
  }
  if (windSpeedKmh >= 18) {
    return 'breezy';
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return 'cloudy';
  }
  return 'sunny';
}

export interface LiveWeatherResult {
  weather: WeatherType;
  tempLevel?: number;
  cityHint?: string;
}

/**
 * Opt-in real-world weather lookup via Browser Geolocation + Open-Meteo (no API key required).
 */
export async function fetchLocalLiveWeather(): Promise<LiveWeatherResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Trình duyệt không hỗ trợ định vị.');
  }

  const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => reject(new Error(err.message || 'Không lấy được vị trí.')),
      { timeout: 8000, maximumAge: 10 * 60_000 }
    );
  });

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude.toFixed(
    3
  )}&longitude=${coords.longitude.toFixed(3)}&current=weather_code,temperature_2m,wind_speed_10m`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Không kết nối được dịch vụ thời tiết.');
  }

  const data = (await response.json()) as {
    current?: {
      weather_code?: number;
      temperature_2m?: number;
      wind_speed_10m?: number;
    };
  };

  const wmo = data.current?.weather_code ?? 0;
  const wind = data.current?.wind_speed_10m ?? 0;
  const tempC = data.current?.temperature_2m;
  const tempLevel =
    typeof tempC === 'number'
      ? Math.max(0, Math.min(100, Math.round(((tempC - 10) / 30) * 100)))
      : undefined;

  return {
    weather: mapWmoCodeToWeather(wmo, wind),
    tempLevel,
  };
}
