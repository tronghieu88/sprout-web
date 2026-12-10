import { useState } from 'react';
import type { GrowthStage, HealthStatus, PlantState } from 'floragen';
import { Clock, Minus, RotateCcw, Sparkles, Wrench } from 'lucide-react';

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
  { stage: 'growing', progress: 55, label: 'Grow' },
  { stage: 'flowering', progress: 76, label: 'Flower' },
  { stage: 'mature', progress: 95, label: 'Mature' },
];

const HEALTH_STATES: { status: HealthStatus; health: number; label: string }[] = [
  { status: 'healthy', health: 95, label: 'Healthy' },
  { status: 'normal', health: 65, label: 'Normal' },
  { status: 'stressed', health: 38, label: 'Stress' },
  { status: 'wilting', health: 15, label: 'Wilt' },
  { status: 'dead', health: 0, label: 'Dead' },
];

function stageFromProgress(progress: number): GrowthStage {
  if (progress >= 85) return 'mature';
  if (progress >= 70) return 'flowering';
  if (progress >= 25) return 'growing';
  if (progress >= 5) return 'sprout';
  return 'seed';
}

function formatHour(hourFloat: number): string {
  const h = Math.floor(hourFloat);
  const m = Math.round((hourFloat - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
        className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 rounded-full border border-stone-700/80 bg-stone-900/95 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg backdrop-blur transition hover:bg-stone-800"
      >
        <Wrench className="h-3.5 w-3.5" />
        <span>DEV Tools</span>
      </button>
    );
  }

  return (
    <aside className="fixed bottom-4 right-4 z-50 w-[340px] rounded-2xl border border-stone-700/80 bg-stone-900/95 p-3.5 text-left text-xs text-stone-100 shadow-2xl backdrop-blur-md space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
            DEV
          </span>
          <span className="font-semibold text-stone-100">
            Time &amp; Visual Preview
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-800 hover:text-stone-100"
          aria-label="Thu gọn DEV bar"
          title="Thu gọn"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Section 1: Real Floragen Engine fast-forward */}
      <div className="rounded-xl bg-stone-800/60 p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-stone-300">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="h-3 w-3 text-emerald-400" />
            Tua thời gian (Floragen Engine)
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleReset()}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-stone-300 transition hover:bg-stone-700 hover:text-white disabled:opacity-50"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[1, 6, 24, 72].map((h) => (
            <button
              key={h}
              type="button"
              disabled={busy}
              onClick={() => void handleFastForward(h)}
              className="rounded-lg bg-emerald-700/85 py-1.5 font-medium text-white transition hover:bg-emerald-600 active:scale-[0.98] disabled:opacity-50"
            >
              +{h}h
            </button>
          ))}
        </div>
      </div>

      {/* Section 2: Visual preview override */}
      <div className="rounded-xl bg-stone-800/60 p-2.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-stone-300">
            <Sparkles className="h-3 w-3 text-amber-400" />
            Xem nhanh giao diện
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                override
                  ? 'bg-amber-400/20 text-amber-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {override ? 'Preview' : 'Real'}
            </span>
          </span>
          {override && (
            <button
              type="button"
              onClick={() => onOverrideChange(null)}
              className="text-[11px] font-medium text-amber-300 hover:text-amber-200 hover:underline"
            >
              Về cây thật
            </button>
          )}
        </div>

        {/* Time-of-day solar angle test */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-stone-300">
            <span>Giờ trong ngày (Nắng / Đêm)</span>
            <div className="flex items-center gap-1.5">
              <span className="tabular-nums font-medium text-amber-200">
                {activeHour === null ? 'Auto' : formatHour(activeHour)}
              </span>
              {activeHour !== null && (
                <button
                  type="button"
                  onClick={() => ensureOverride({ hourOverride: null })}
                  className="rounded bg-stone-700 px-1.5 py-0.5 text-[10px] text-stone-200 hover:bg-stone-600"
                >
                  Auto
                </button>
              )}
            </div>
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

        {/* Growth progress slider & 5 stages */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-stone-300">
            <span>
              Giai đoạn: <strong className="capitalize text-white">{activeStage}</strong>
            </span>
            <span className="tabular-nums font-medium text-emerald-300">
              {activeProgress.toFixed(0)}%
            </span>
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
          <div className="grid grid-cols-5 gap-1">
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
                className={`rounded-md py-1 text-[10px] whitespace-nowrap transition ${
                  activeStage === s.stage
                    ? 'bg-emerald-500 font-semibold text-stone-950'
                    : 'bg-stone-700/80 text-stone-200 hover:bg-stone-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Health status buttons */}
        <div className="space-y-1.5">
          <div className="text-[11px] text-stone-300">
            Sức khỏe: <strong className="capitalize text-white">{activeHealth}</strong>
          </div>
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
                className={`rounded-md py-1 text-[10px] whitespace-nowrap transition ${
                  activeHealth === h.status
                    ? 'bg-amber-400 font-semibold text-stone-950'
                    : 'bg-stone-700/80 text-stone-200 hover:bg-stone-700'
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
