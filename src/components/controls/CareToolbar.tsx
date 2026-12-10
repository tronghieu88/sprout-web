import { Droplets, FastForward, Moon, Sparkles, Sprout, Sun, Thermometer } from 'lucide-react';
import type { CareAction, EnvironmentSnapshot } from 'floragen';
import type { EnvControlMode, TimeScale } from '@/store/settingsStore';

interface CareToolbarProps {
  environment: EnvironmentSnapshot;
  envMode: EnvControlMode;
  timeScale: TimeScale;
  onEnvModeChange: (mode: EnvControlMode) => void;
  onTimeScaleChange: (scale: TimeScale) => void;
  onCare: (action: CareAction) => void;
  onEnvironmentChange: (patch: Partial<EnvironmentSnapshot>) => void;
  disabled?: boolean;
}

const SPEED_OPTIONS: { value: TimeScale; label: string; hint: string }[] = [
  { value: 1, label: '1x', hint: 'Thời gian thực' },
  { value: 10, label: '10x', hint: '1 phút = 10 phút' },
  { value: 60, label: '60x', hint: '1 phút = 1 giờ' },
  { value: 360, label: '360x', hint: '1 phút = 6 giờ' },
];

export function CareToolbar({
  environment,
  envMode,
  timeScale,
  onEnvModeChange,
  onTimeScaleChange,
  onCare,
  onEnvironmentChange,
  disabled = false,
}: CareToolbarProps) {
  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-4">
      {/* Primary Care Actions */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Chăm sóc cây
          </h2>
          <span className="text-[11px] text-stone-400">Tác động trực tiếp lên Floragen</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCare('water')}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50/70 px-2 py-2.5 text-[11px] font-medium whitespace-nowrap text-sky-800 transition hover:bg-sky-100 active:scale-[0.98] disabled:opacity-50"
          >
            <Droplets className="h-4 w-4 text-sky-600" />
            <span>Tưới nước</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCare('fertilize')}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2 py-2.5 text-[11px] font-medium whitespace-nowrap text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.98] disabled:opacity-50"
          >
            <Sprout className="h-4 w-4 text-emerald-600" />
            <span>Bón phân</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onCare('super_fertilize')}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-2 py-2.5 text-[11px] font-medium whitespace-nowrap text-amber-800 transition hover:bg-amber-100 active:scale-[0.98] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-amber-600" />
            <span>Dinh dưỡng+</span>
          </button>
        </div>
      </div>

      {/* Environment Mode: Auto (Browser) vs Manual */}
      <div className="border-t border-stone-100 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide whitespace-nowrap text-stone-500">
            Môi trường
          </span>
          <div className="inline-flex shrink-0 rounded-lg bg-stone-100 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onEnvModeChange('auto')}
              title="Tự động cập nhật theo giờ & hoạt động trình duyệt"
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition ${
                envMode === 'auto'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              Tự động
            </button>
            <button
              type="button"
              onClick={() => onEnvModeChange('manual')}
              className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition ${
                envMode === 'manual'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              Chỉnh tay
            </button>
          </div>
        </div>

        {/* Light slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span className="flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              Ánh sáng
            </span>
            <span className="tabular-nums font-medium">{Math.round(environment.lightLevel)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(environment.lightLevel)}
            disabled={envMode === 'auto'}
            onChange={(e) =>
              onEnvironmentChange({ lightLevel: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Temp slider (maps 0-100 normalized Floragen tempLevel <-> 10°C-40°C display) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span className="flex items-center gap-1.5">
              <Thermometer className="h-3.5 w-3.5 text-rose-500" />
              Nhiệt độ
            </span>
            <span className="tabular-nums font-medium">
              {(10 + (environment.tempLevel / 100) * 30).toFixed(1)}°C
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(environment.tempLevel)}
            disabled={envMode === 'auto'}
            onChange={(e) =>
              onEnvironmentChange({ tempLevel: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Resting Cycle toggle */}
        <div className="flex items-center justify-between pt-0.5 text-xs text-stone-600">
          <span className="flex items-center gap-1.5">
            <Moon className="h-3.5 w-3.5 text-indigo-500" />
            Chu kỳ nghỉ ngơi
          </span>
          <button
            type="button"
            disabled={envMode === 'auto'}
            onClick={() =>
              onEnvironmentChange({ isRestingCycle: !environment.isRestingCycle })
            }
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
              environment.isRestingCycle
                ? 'bg-indigo-100 text-indigo-800'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {environment.isRestingCycle ? 'Đang nghỉ' : 'Hoạt động'}
          </button>
        </div>

        {/* Simulation Speed (Time Scale) */}
        <div className="border-t border-stone-100 pt-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-600">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <FastForward className="h-3.5 w-3.5 text-emerald-600" />
              <span>Tốc độ thời gian</span>
            </span>
            <span className="text-[11px] text-stone-400">
              {SPEED_OPTIONS.find((s) => s.value === timeScale)?.hint}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-stone-100 p-0.5 text-[11px]">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onTimeScaleChange(opt.value)}
                className={`rounded-md py-1 font-medium whitespace-nowrap transition ${
                  timeScale === opt.value
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
