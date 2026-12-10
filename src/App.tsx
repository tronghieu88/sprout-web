import { useCallback, useEffect, useState } from 'react';
import type { CareAction } from 'floragen';
import { usePlantStore } from '@/store/plantStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  computeAtmosphere,
  getCurrentLocalHourFloat,
  sampleToEnvironmentSnapshot,
  startBrowserEnvObserver,
  type AtmosphereState,
} from '@/services/browserEnv';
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
    events,
    environment,
    isLoading,
    initOrRestore,
    syncOffline,
    syncLive,
    applyCare,
    updateEnvironment,
    fastForwardHours,
    resetPlant,
  } = usePlantStore();

  const { potStyle, envMode, timeScale, setPotStyle, setEnvMode, setTimeScale } =
    useSettingsStore();

  const [atmosphere, setAtmosphere] = useState<AtmosphereState>(() =>
    computeAtmosphere(getCurrentLocalHourFloat())
  );
  const [careEffect, setCareEffect] = useState<CareAction | null>(null);
  const [devOverride, setDevOverride] = useState<DevVisualOverride | null>(null);

  useEffect(() => {
    void initOrRestore();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncOffline();
      }
    };

    const tickIntervalMs = timeScale > 1 ? 5_000 : 60_000;
    const liveTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncLive();
      }
    }, tickIntervalMs);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(liveTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [initOrRestore, syncOffline, syncLive, timeScale]);

  useEffect(() => {
    const stop = startBrowserEnvObserver((sample) => {
      setAtmosphere(sample.atmosphere);
      if (useSettingsStore.getState().envMode === 'auto') {
        const currentEnv = usePlantStore.getState().environment;
        updateEnvironment(sampleToEnvironmentSnapshot(sample, currentEnv));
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

  const effectiveLight =
    import.meta.env.DEV && devOverride?.hourOverride != null
      ? activeAtmosphere.naturalLightLevel
      : environment.lightLevel;

  const effectiveResting =
    import.meta.env.DEV && devOverride?.hourOverride != null
      ? activeAtmosphere.isNight
      : environment.isRestingCycle;

  return (
    <main className="min-h-screen flex flex-col justify-center px-4 py-5 sm:px-6 lg:h-screen lg:overflow-hidden">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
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
            {/* Left Column: Care & Environment + Customization */}
            <div className="space-y-4 order-2 lg:order-1">
              <CareToolbar
                environment={environment}
                envMode={envMode}
                timeScale={timeScale}
                onEnvModeChange={setEnvMode}
                onTimeScaleChange={setTimeScale}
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
                potStyle={potStyle}
                lightLevel={effectiveLight}
                isRestingCycle={effectiveResting}
                careEffect={careEffect}
              />
            </div>

            {/* Right Column: Biological Stats + Dedicated Event Log */}
            <div className="space-y-4 order-3">
              <StatsPanel plant={displayedPlant} soilMoisture={soilMoisture} />
              <EventLog events={events} />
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
