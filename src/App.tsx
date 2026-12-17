import { useCallback, useEffect, useState } from 'react';
import type { CareAction } from 'floragen';
import { usePlantStore } from '@/store/plantStore';
import {
  useSettingsStore,
  type DayPeriodMode,
  type TimeScale,
} from '@/store/settingsStore';
import {
  computeAtmosphere,
  getCurrentLocalHourFloat,
  sampleToEnvironmentSnapshot,
  startBrowserEnvObserver,
  type AtmosphereState,
} from '@/services/browserEnv';
import {
  applyWeatherToEnvironment,
  type WeatherMode,
  type WeatherType,
} from '@/services/weather';
import { diagnoseDeathCause } from '@/services/simulation';
import { PlantViewport } from '@/components/terrarium/PlantViewport';
import { CareToolbar } from '@/components/controls/CareToolbar';
import {
  StatsPanel,
  TerrariumCustomization,
} from '@/components/controls/StatsPanel';
import { EventLog } from '@/components/controls/EventLog';
import {
  DevPreviewBar,
  type DevVisualOverride,
} from '@/components/dev/DevPreviewBar';

export function App() {
  const {
    plant,
    soilMoisture,
    weather,
    isFetchingWeather,
    liveWeatherError,
    events,
    environment,
    isLoading,
    initOrRestore,
    syncOffline,
    syncLive,
    refreshWeather,
    applyCare,
    updateEnvironment,
    fastForwardHours,
    resetPlant,
  } = usePlantStore();

  const {
    potStyle,
    envMode,
    timeScale,
    weatherMode,
    dayMode,
    setPotStyle,
    setEnvMode,
    setTimeScale,
    setWeatherMode,
    setManualWeather,
    setDayMode,
  } = useSettingsStore();

  const [atmosphere, setAtmosphere] = useState<AtmosphereState>(() =>
    computeAtmosphere(getCurrentLocalHourFloat())
  );
  const [careEffect, setCareEffect] = useState<CareAction | null>(null);
  const [devOverride, setDevOverride] = useState<DevVisualOverride | null>(null);

  useEffect(() => {
    void initOrRestore().then(() => {
      if (useSettingsStore.getState().weatherMode === 'live') {
        void refreshWeather();
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncOffline();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [initOrRestore, syncOffline, refreshWeather]);

  useEffect(() => {
    const tickIntervalMs = timeScale > 1 ? 5_000 : 60_000;
    const liveTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncLive();
      }
    }, tickIntervalMs);
    return () => window.clearInterval(liveTimer);
  }, [syncLive, timeScale]);

  // Periodically refresh real-world weather if user opted into 'live' mode
  useEffect(() => {
    if (weatherMode !== 'live') return;
    const weatherTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshWeather();
      }
    }, 15 * 60_000);
    return () => window.clearInterval(weatherTimer);
  }, [weatherMode, refreshWeather]);

  useEffect(() => {
    const stop = startBrowserEnvObserver((sample) => {
      setAtmosphere(sample.atmosphere);
      const settings = useSettingsStore.getState();
      if (settings.envMode === 'auto') {
        const currentEnv = usePlantStore.getState().environment;
        const simPlant = usePlantStore.getState().plant;
        const nextAtmo =
          settings.dayMode === 'day'
            ? computeAtmosphere(12)
            : settings.dayMode === 'night'
              ? computeAtmosphere(23)
              : settings.timeScale > 1 && simPlant
                ? computeAtmosphere(
                    getCurrentLocalHourFloat(new Date(simPlant.lastUpdatedAt))
                  )
                : sample.atmosphere;
        updateEnvironment(
          sampleToEnvironmentSnapshot(
            { ...sample, atmosphere: nextAtmo },
            currentEnv,
            settings.weatherMode !== 'live'
          )
        );
      }
    });
    return stop;
  }, [updateEnvironment]);

  const handleCare = useCallback(
    async (action: CareAction) => {
      setCareEffect(action);
      await applyCare(action);
      window.setTimeout(() => {
        setCareEffect((prev) => (prev === action ? null : prev));
      }, 950);
    },
    [applyCare]
  );

  const handleTimeScaleChange = useCallback(
    async (scale: TimeScale) => {
      await syncLive();
      setTimeScale(scale);
    },
    [syncLive, setTimeScale]
  );

  const handleWeatherModeChange = useCallback(
    async (mode: WeatherMode) => {
      setWeatherMode(mode);
      await refreshWeather();
    },
    [setWeatherMode, refreshWeather]
  );

  const handleManualWeatherChange = useCallback(
    async (nextWeather: WeatherType) => {
      setManualWeather(nextWeather);
      setWeatherMode('manual');
      await refreshWeather();
    },
    [setManualWeather, setWeatherMode, refreshWeather]
  );

  const handleDayModeChange = useCallback(
    (mode: DayPeriodMode) => {
      setDayMode(mode);
      if (envMode === 'auto') {
        const targetAtmo =
          mode === 'day'
            ? computeAtmosphere(12)
            : mode === 'night'
              ? computeAtmosphere(23)
              : timeScale > 1 && plant
                ? computeAtmosphere(getCurrentLocalHourFloat(new Date(plant.lastUpdatedAt)))
                : atmosphere;
        updateEnvironment({
          lightLevel: targetAtmo.naturalLightLevel,
          ...(weatherMode !== 'live' ? { tempLevel: targetAtmo.naturalTempLevel } : {}),
          isRestingCycle: targetAtmo.isNight,
        });
      }
    },
    [setDayMode, envMode, timeScale, plant, atmosphere, updateEnvironment]
  );

  const handlePlantNewSeed = useCallback(
    async (speciesId: string) => {
      setDevOverride(null);
      await resetPlant(speciesId);
    },
    [resetPlant]
  );

  const activeAtmosphere =
    import.meta.env.DEV && devOverride?.hourOverride != null
      ? computeAtmosphere(devOverride.hourOverride)
      : dayMode === 'day'
        ? computeAtmosphere(12)
        : dayMode === 'night'
          ? computeAtmosphere(23)
          : timeScale > 1 && plant
            ? computeAtmosphere(getCurrentLocalHourFloat(new Date(plant.lastUpdatedAt)))
            : atmosphere;

  const displayedPlant =
    import.meta.env.DEV && plant && devOverride
      ? {
          ...plant,
          growthStage: devOverride.growthStage,
          growthProgress: devOverride.growthProgress,
          healthStatus: devOverride.healthStatus,
          health: devOverride.health,
        }
      : plant;

  const baseEnvForDisplay =
    (import.meta.env.DEV && devOverride?.hourOverride != null) ||
    envMode === 'auto'
      ? {
          ...environment,
          lightLevel: activeAtmosphere.naturalLightLevel,
          ...(weatherMode !== 'live'
            ? { tempLevel: activeAtmosphere.naturalTempLevel }
            : {}),
          isRestingCycle: activeAtmosphere.isNight,
        }
      : environment;

  const weatherAdjustedEnv = applyWeatherToEnvironment(
    baseEnvForDisplay,
    weather,
    weatherMode === 'live'
  );

  return (
    <main className="min-h-screen flex flex-col justify-center px-4 py-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col items-center justify-between gap-1 text-center sm:flex-row sm:text-left">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-emerald-900">
              Sprout
            </h1>
            <p className="text-xs text-stone-500">
              2.5D Digital Terrarium powered by Floragen Engine
            </p>
          </div>
          <p className="text-[11px] text-stone-400">
            Nhấn giữ và kéo để xoay nghiêng chậu · Click vào cây để xem nhanh chỉ số
          </p>
        </header>

        {isLoading || !displayedPlant ? (
          <div className="py-16 text-center text-sm text-stone-500">
            Đang tải terrarium...
          </div>
        ) : (
          <div className="grid items-center gap-5 lg:grid-cols-[330px_minmax(0,1fr)_330px]">
            {/* Left Column: Care & Weather & Environment + Customization */}
            <div className="space-y-3 order-2 lg:order-1">
              <CareToolbar
                environment={baseEnvForDisplay}
                envMode={envMode}
                timeScale={timeScale}
                weather={weather}
                weatherMode={weatherMode}
                dayMode={dayMode}
                isNight={activeAtmosphere.isNight}
                isFetchingWeather={isFetchingWeather}
                liveWeatherError={liveWeatherError}
                onEnvModeChange={setEnvMode}
                onTimeScaleChange={(scale) => void handleTimeScaleChange(scale)}
                onWeatherModeChange={(mode) => void handleWeatherModeChange(mode)}
                onManualWeatherChange={(w) => void handleManualWeatherChange(w)}
                onDayModeChange={handleDayModeChange}
                onCare={(action) => void handleCare(action)}
                onEnvironmentChange={updateEnvironment}
                disabled={displayedPlant.healthStatus === 'dead'}
              />
              <TerrariumCustomization
                currentSpeciesId={displayedPlant.speciesId}
                isDead={displayedPlant.healthStatus === 'dead'}
                potStyle={potStyle}
                onPotStyleChange={setPotStyle}
                onPlantNewSeed={(speciesId) => void handlePlantNewSeed(speciesId)}
              />
            </div>

            {/* Center Column: Hero 2.5D Terrarium */}
            <div className="order-1 lg:order-2">
              <PlantViewport
                plant={displayedPlant}
                soilMoisture={soilMoisture}
                atmosphere={activeAtmosphere}
                weather={weather}
                potStyle={potStyle}
                lightLevel={weatherAdjustedEnv.lightLevel}
                isRestingCycle={weatherAdjustedEnv.isRestingCycle}
                careEffect={careEffect}
              />
            </div>

            {/* Right Column: Biological Stats + Dedicated Event Log */}
            <div className="space-y-4 order-3">
              <StatsPanel plant={displayedPlant} soilMoisture={soilMoisture} />
              <EventLog
                events={events}
                deathReason={diagnoseDeathCause(displayedPlant, soilMoisture)?.title ?? null}
              />
            </div>
          </div>
        )}
      </div>

      {import.meta.env.DEV && plant && (
        <DevPreviewBar
          plant={plant}
          override={devOverride}
          onOverrideChange={setDevOverride}
          onFastForward={fastForwardHours}
          onReset={() => resetPlant(plant.speciesId)}
        />
      )}
    </main>
  );
}

export default App;
