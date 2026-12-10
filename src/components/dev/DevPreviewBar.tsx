import { useState } from 'react';
import type { GrowthStage, HealthStatus, PlantState } from 'floragen';

export interface DevVisualOverride {
  growthStage: GrowthStage;
  growthProgress: number;
  healthStatus: HealthStatus;
  health: number;
  hourOverride: number | null;
}

interface DevPreviewBarProps {
  plant: PlantState;
  override: DevVisualOverride | null;
  onOverrideChange: (override: DevVisualOverride | null) => void;
  onFastForward: (hours: number) => Promise<void>;
  onReset: () => Promise<void>;
}

const STAGES: { stage: GrowthStage; progress: number; label: string }[] = [
  { stage: 'seed', progress: 0, label: 'Seed' },
  { stage: 'sprout', progress: 12, label: 'Sprout' },
  { stage: 'growing', progress: 55, label: 'Growing' },
  { stage: 'mature', progress: 95, label: 'Mature' },
];

const HEALTH_STATES: { status: HealthStatus; health: number; label: string }[] = [
  { status: 'healthy', health: 95, label: 'Healthy' },
  { status: 'normal', health: 65, label: 'Normal' },
  { status: 'stressed', health: 38, label: 'Stressed' },
  { status: 'wilting', health: 15, label: 'Wilting' },
  { status: 'dead', health: 0, label: 'Dead' },
];

function stageFromProgress(progress: number): GrowthStage {
  if (progress >= 85) return 'mature';
  if (progress >= 70) return 'flowering';
  if (progress >= 25) return 'growing';
  if (progress >= 5) return 'sprout';
  return 'seed';
}

export function DevPreviewBar({
  plant,
  override,
  onOverrideChange,
  onFastForward,
  onReset,
}: DevPreviewBarProps) {
  const [collapsed, setCollapsed] = useState(true);
  const [busy, setBusy] = useState(false);

  const activeProgress = override?.growthProgress ?? plant.growthProgress;
  const activeStage = override?.growthStage ?? plant.growthStage;
  const activeHealth = override?.healthStatus ?? plant.healthStatus;
  const activeHour = override?.hourOverride ?? null;

  const ensureOverride = (patch: Partial<DevVisualOverride>) => {
    const base: DevVisualOverride = override ?? {
      growthStage: plant.growthStage,
      growthProgress: plant.growthProgress,
      healthStatus: plant.healthStatus,
      health: plant.health,
      hourOverride: null,
    };
    onOverrideChange({ ...base, ...patch });
  };

  const handleFastForward = async (hours: number) => {
    setBusy(true);
    try {
      onOverrideChange(null);
      await onFastForward(hours);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      onOverrideChange(null);
      await onReset();
    } finally {
      setBusy(false);
    }
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="fixed bottom-4 right-4 z-50 rounded-full bg-stone-900 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg hover:bg-stone-800"
      >
        DEV Tools
      </button>
    );
  }

  return (
    <aside className="fixed bottom-4 right-4 z-50 w-80 rounded-2xl border border-stone-700 bg-stone-900/95 p-3.5 text-left text-xs text-stone-100 shadow-2xl backdrop-blur">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
            DEV
          </span>
          <span className="font-semibold text-stone-100">Time &amp; Visual Preview</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded px-1.5 py-0.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          aria-label="Collapse dev bar"
        >
          —
        </button>
      </div>

      {/* Real Floragen engine time fast-forward */}
      <div className="mb-3 space-y-1.5">
        <div className="text-[11px] font-medium text-stone-400">
          Tua thời gian (Floragen Engine)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[1, 6, 24, 72].map((h) => (
            <button
              key={h}
              type="button"
              disabled={busy}
              onClick={() => void handleFastForward(h)}
              className="rounded-lg bg-emerald-700/80 px-2.5 py-1 font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              +{h}h
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleReset()}
            className="ml-auto rounded-lg bg-stone-700 px-2.5 py-1 text-stone-200 hover:bg-stone-600 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Visual preview override */}
      <div className="space-y-2.5 border-t border-stone-700/80 pt-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-stone-400">
            Xem nhanh giao diện {override ? '(Preview)' : '(Real)'}
          </span>
          {override && (
            <button
              type="button"
              onClick={() => onOverrideChange(null)}
              className="text-[11px] text-amber-300 underline hover:text-amber-200"
            >
              Quay về cây thật
            </button>
          )}
        </div>

        {/* Time-of-day solar angle test */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-stone-300">
            <span>Giờ trong ngày (Nắng/Bóng)</span>
            <span className="tabular-nums">
              {activeHour === null ? 'Auto' : `${activeHour.toFixed(1)}h`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={23.5}
            step={0.5}
            value={activeHour ?? 12}
            onChange={(e) =>
              ensureOverride({ hourOverride: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-amber-400"
          />
        </div>

        {/* Growth progress slider */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-stone-300">
            <span>Growth: {activeStage}</span>
            <span className="tabular-nums">{activeProgress.toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(activeProgress)}
            onChange={(e) => {
              const progress = Number(e.target.value);
              ensureOverride({
                growthProgress: progress,
                growthStage: stageFromProgress(progress),
              });
            }}
            className="h-1.5 w-full cursor-pointer accent-emerald-400"
          />
          <div className="grid grid-cols-4 gap-1">
            {STAGES.map((s) => (
              <button
                key={s.stage}
                type="button"
                onClick={() =>
                  ensureOverride({
                    growthStage: s.stage,
                    growthProgress: s.progress,
                  })
                }
                className={`rounded-md py-1 text-[11px] transition ${
                  activeStage === s.stage
                    ? 'bg-emerald-500 font-semibold text-stone-950'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Health status buttons */}
        <div className="space-y-1">
          <div className="text-[11px] text-stone-300">Health: {activeHealth}</div>
          <div className="grid grid-cols-5 gap-1">
            {HEALTH_STATES.map((h) => (
              <button
                key={h.status}
                type="button"
                onClick={() =>
                  ensureOverride({
                    healthStatus: h.status,
                    health: h.health,
                  })
                }
                className={`rounded-md py-1 text-[10px] transition ${
                  activeHealth === h.status
                    ? 'bg-amber-400 font-semibold text-stone-950'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
