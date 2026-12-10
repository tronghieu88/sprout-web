import { BUILTIN_SPECIES, type PlantState } from 'floragen';
import { RefreshCw } from 'lucide-react';
import type { PotStyle } from '@/store/settingsStore';

interface StatsPanelProps {
  plant: PlantState;
}

export function StatsPanel({ plant }: StatsPanelProps) {
  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-2.5 text-left">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Chỉ số sinh học
        </h2>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium capitalize text-emerald-800">
          {plant.growthStage} · {plant.healthStatus}
        </span>
      </div>

      <div className="space-y-2">
        <MetricBar label="Phát triển" value={plant.growthProgress} color="bg-lime-500" />
        <MetricBar label="Sức khỏe" value={plant.health} color="bg-emerald-500" />
        <MetricBar label="Năng lượng" value={plant.internalEnergy} color="bg-amber-400" />
        <MetricBar label="Độ ẩm" value={plant.turgor} color="bg-sky-400" />
        <MetricBar label="Mệt mỏi" value={plant.fatigue} color="bg-rose-400" />
      </div>

      <div className="flex justify-between border-t border-stone-100 pt-2 text-[11px] text-stone-500">
        <span>Tuổi: {plant.ageHours.toFixed(1)}h</span>
        <span>
          Hành vi: <strong className="capitalize text-stone-700">{plant.lastAction}</strong>
        </span>
        <span>Hạt: {plant.seedsProduced}</span>
      </div>
    </section>
  );
}

interface TerrariumCustomizationProps {
  currentSpeciesId: string;
  potStyle: PotStyle;
  onPotStyleChange: (style: PotStyle) => void;
  onPlantNewSeed: (speciesId: string) => void;
}

const POT_OPTIONS: { id: PotStyle; label: string; swatch: string }[] = [
  { id: 'terracotta', label: 'Gốm nâu', swatch: 'bg-[#c8704a]' },
  { id: 'ceramic-white', label: 'Sứ kem', swatch: 'bg-[#ede7de] border border-stone-300' },
  { id: 'slate-stone', label: 'Đá xám', swatch: 'bg-[#68727d]' },
];

export function TerrariumCustomization({
  currentSpeciesId,
  potStyle,
  onPotStyleChange,
  onPlantNewSeed,
}: TerrariumCustomizationProps) {
  const speciesList = Object.values(BUILTIN_SPECIES);

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-3 text-left">
      <div>
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
          Kiểu chậu
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {POT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onPotStyleChange(opt.id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                potStyle === opt.id
                  ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              <span className={`h-3 w-3 shrink-0 rounded-full ${opt.swatch}`} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-stone-100 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Gieo hạt loài mới
          </span>
          <RefreshCw className="h-3 w-3 text-stone-400" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {speciesList.map((sp) => {
            const active = sp.id === currentSpeciesId;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onPlantNewSeed(sp.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <div className="text-xs font-semibold text-stone-800">{sp.name}</div>
                <div className="text-[10px] text-stone-500">
                  {sp.isNocturnal ? 'Ưa đêm' : 'Ưa sáng'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function MetricBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 text-stone-600">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="w-9 text-right tabular-nums font-medium text-stone-700">
        {clamped.toFixed(0)}%
      </span>
    </div>
  );
}
