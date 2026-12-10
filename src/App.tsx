import { useEffect, useState } from 'react';
import { usePlantStore } from '@/store/plantStore';
import { PlantViewport } from '@/components/terrarium/PlantViewport';
import {
  DevPreviewBar,
  type DevVisualOverride,
} from '@/components/dev/DevPreviewBar';

export function App() {
  const {
    plant,
    isLoading,
    initOrRestore,
    syncOffline,
    fastForwardHours,
    resetPlant,
  } = usePlantStore();
  const [devOverride, setDevOverride] = useState<DevVisualOverride | null>(null);

  useEffect(() => {
    void initOrRestore();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncOffline();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [initOrRestore, syncOffline]);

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

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="text-center space-y-3 max-w-md w-full">
        <h1 className="text-3xl font-bold tracking-tight text-emerald-800">
          Sprout
        </h1>
        <p className="text-stone-600">
          2.5D Digital Terrarium powered by Floragen Engine
        </p>

        {displayedPlant && <PlantViewport plant={displayedPlant} />}

        {isLoading ? (
          <p className="text-sm text-stone-500">Loading terrarium...</p>
        ) : displayedPlant ? (
          <div className="rounded-xl border border-stone-200 bg-white p-4 text-left text-sm space-y-1 shadow-sm">
            <div>
              <span className="font-medium text-stone-700">Species:</span>{' '}
              {displayedPlant.speciesId}
            </div>
            <div>
              <span className="font-medium text-stone-700">Stage:</span>{' '}
              {displayedPlant.growthStage} ({displayedPlant.growthProgress.toFixed(1)}%)
            </div>
            <div>
              <span className="font-medium text-stone-700">Health:</span>{' '}
              {displayedPlant.healthStatus} ({displayedPlant.health.toFixed(1)}/100)
            </div>
            <div>
              <span className="font-medium text-stone-700">Energy:</span>{' '}
              {displayedPlant.internalEnergy.toFixed(1)}/100
            </div>
          </div>
        ) : null}
      </div>

      {import.meta.env.DEV && plant && (
        <DevPreviewBar
          plant={plant}
          override={devOverride}
          onOverrideChange={setDevOverride}
          onFastForward={fastForwardHours}
          onReset={() => resetPlant()}
        />
      )}
    </main>
  );
}

export default App;
