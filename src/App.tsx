import { useEffect } from 'react';
import { usePlantStore } from '@/store/plantStore';
import { PlantViewport } from '@/components/terrarium/PlantViewport';

export function App() {
  const { plant, isLoading, initOrRestore, syncOffline } = usePlantStore();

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

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="text-center space-y-3 max-w-md w-full">
        <h1 className="text-3xl font-bold tracking-tight text-emerald-800">
          Sprout
        </h1>
        <p className="text-stone-600">
          2.5D Digital Terrarium powered by Floragen Engine
        </p>

        {plant && <PlantViewport plant={plant} />}

        {isLoading ? (
          <p className="text-sm text-stone-500">Loading terrarium...</p>
        ) : plant ? (
          <div className="rounded-xl border border-stone-200 bg-white p-4 text-left text-sm space-y-1 shadow-sm">
            <div>
              <span className="font-medium text-stone-700">Species:</span>{' '}
              {plant.speciesId}
            </div>
            <div>
              <span className="font-medium text-stone-700">Stage:</span>{' '}
              {plant.growthStage} ({plant.growthProgress.toFixed(1)}%)
            </div>
            <div>
              <span className="font-medium text-stone-700">Health:</span>{' '}
              {plant.healthStatus} ({plant.health.toFixed(1)}/100)
            </div>
            <div>
              <span className="font-medium text-stone-700">Energy:</span>{' '}
              {plant.internalEnergy.toFixed(1)}/100
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default App;
