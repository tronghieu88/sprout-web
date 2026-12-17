import { useEffect, useState } from 'react';
import { BUILTIN_SPECIES, type PlantState } from 'floragen';
import { diagnoseDeathCause, getSpeciesById } from '@/services/simulation';
import {
  Activity,
  BatteryCharging,
  Clock,
  Droplets,
  Heart,
  RefreshCw,
  Sparkles,
  Sprout,
  Zap,
} from 'lucide-react';
import type { PotStyle } from '@/store/settingsStore';

interface StatsPanelProps {
  plant: PlantState;
  soilMoisture: number;
}

const STAGE_LABELS: Record<PlantState['growthStage'], string> = {
  seed: 'Hạt giống',
  sprout: 'Nảy mầm',
  growing: 'Đang lớn',
  flowering: 'Ra hoa',
  mature: 'Trưởng thành',
};

const HEALTH_BADGE: Record<
  PlantState['healthStatus'],
  { label: string; cls: string }
> = {
  healthy: { label: 'Khỏe mạnh', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  normal: { label: 'Bình thường', cls: 'bg-lime-50 text-lime-800 border-lime-200' },
  stressed: { label: 'Căng thẳng', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  wilting: { label: 'Đang héo', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
  dead: { label: 'Đã chết', cls: 'bg-stone-100 text-stone-600 border-stone-200' },
};

const ACTION_LABELS: Record<PlantState['lastAction'], string> = {
  grow: 'Phát triển',
  rest: 'Nghỉ ngơi',
  conserve: 'Tiết kiệm',
  survival: 'Sinh tồn',
  reproduce: 'Sinh sản',
};

export function StatsPanel({ plant, soilMoisture }: StatsPanelProps) {
  const species = getSpeciesById(plant.speciesId);
  const maxLifespanHours = species.maxLifespanHours;
  const ageDays = (plant.ageHours / 24).toFixed(1);
  const maxDays = (maxLifespanHours / 24).toFixed(0);
  const healthBadge = HEALTH_BADGE[plant.healthStatus] ?? HEALTH_BADGE.healthy;
  const isDrySoil = soilMoisture < 25;
  const deathCause = diagnoseDeathCause(plant, soilMoisture);

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-3 text-left">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Chỉ số sinh học
        </h2>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${healthBadge.cls}`}
        >
          {STAGE_LABELS[plant.growthStage] ?? plant.growthStage} · {healthBadge.label}
        </span>
      </div>

      <div className="space-y-2">
        <MetricBar
          icon={<Sprout className="h-3.5 w-3.5 text-lime-600" />}
          label="Phát triển"
          value={plant.growthProgress}
          color="bg-lime-500"
        />
        <MetricBar
          icon={<Heart className="h-3.5 w-3.5 text-emerald-600" />}
          label="Sức khỏe"
          value={plant.health}
          color="bg-emerald-500"
        />
        <MetricBar
          icon={<Zap className="h-3.5 w-3.5 text-amber-500" />}
          label="Năng lượng"
          value={plant.internalEnergy}
          color="bg-amber-400"
        />
        <MetricBar
          icon={<Droplets className="h-3.5 w-3.5 text-teal-500" />}
          label="Độ tươi"
          value={plant.turgor}
          color="bg-teal-400"
        />
        <MetricBar
          icon={<Droplets className={`h-3.5 w-3.5 ${isDrySoil ? 'text-orange-500' : 'text-sky-500'}`} />}
          label="Độ ẩm đất"
          value={soilMoisture}
          color={isDrySoil ? 'bg-orange-400' : 'bg-sky-400'}
        />
        <MetricBar
          icon={<BatteryCharging className="h-3.5 w-3.5 text-rose-500" />}
          label="Mệt mỏi"
          value={plant.fatigue}
          color="bg-rose-400"
        />
      </div>

      {deathCause ? (
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-[11px] text-stone-700">
          <div className="font-semibold text-stone-800">
            Nguyên nhân: {deathCause.title}
          </div>
          <div className="mt-0.5 text-stone-600">{deathCause.detail}</div>
        </div>
      ) : (
        isDrySoil && (
          <div className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[11px] font-medium text-orange-800">
            Đất đang khô — hãy tưới nước để cây không bị mất sức!
          </div>
        )
      )}

      <div className="grid grid-cols-3 gap-1.5 border-t border-stone-100 pt-2.5 text-[11px]">
        <div
          className="flex items-center gap-1.5 rounded-lg bg-stone-50 px-2 py-1.5 text-stone-600"
          title={`Tuổi: ${ageDays} / ${maxDays} ngày (${plant.ageHours.toFixed(1)} / ${maxLifespanHours} giờ)`}
        >
          <Clock className="h-3 w-3 shrink-0 text-stone-400" />
          <span className="truncate tabular-nums">
            {plant.ageHours.toFixed(1)}/{maxLifespanHours}h
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-stone-50 px-2 py-1.5 text-stone-600">
          <Activity className="h-3 w-3 shrink-0 text-emerald-600" />
          <span className="truncate font-medium text-stone-700">
            {ACTION_LABELS[plant.lastAction] ?? plant.lastAction}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-stone-50 px-2 py-1.5 text-stone-600">
          <Sparkles className="h-3 w-3 shrink-0 text-amber-500" />
          <span className="truncate tabular-nums">{plant.seedsProduced} hạt</span>
        </div>
      </div>
    </section>
  );
}

interface TerrariumCustomizationProps {
  currentSpeciesId: string;
  isDead?: boolean;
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
  isDead = false,
  potStyle,
  onPotStyleChange,
  onPlantNewSeed,
}: TerrariumCustomizationProps) {
  const speciesList = Object.values(BUILTIN_SPECIES);
  const [confirmSpeciesId, setConfirmSpeciesId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmSpeciesId) return;
    const timer = window.setTimeout(() => setConfirmSpeciesId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmSpeciesId]);

  const handleSeedRequest = (speciesId: string) => {
    if (isDead || confirmSpeciesId === speciesId) {
      setConfirmSpeciesId(null);
      onPlantNewSeed(speciesId);
      return;
    }
    setConfirmSpeciesId(speciesId);
  };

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
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition ${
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

      <div className="border-t border-stone-100 pt-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Gieo hạt loài mới
          </span>
          <button
            type="button"
            onClick={() => handleSeedRequest(currentSpeciesId)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition ${
              confirmSpeciesId === currentSpeciesId
                ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <RefreshCw className="h-3 w-3" />
            <span>
              {confirmSpeciesId === currentSpeciesId
                ? 'Bấm lại để xác nhận'
                : 'Trồng lại từ đầu'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {speciesList.map((sp) => {
            const active = sp.id === currentSpeciesId;
            const confirming = confirmSpeciesId === sp.id && !active;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => handleSeedRequest(sp.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                  confirming
                    ? 'border-rose-400 bg-rose-50'
                    : active
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <div className="text-xs font-semibold text-stone-800">
                  {confirming ? `Gieo ${sp.name}?` : sp.name}
                </div>
                <div className="text-[10px] text-stone-500">
                  {confirming
                    ? 'Bấm lại để trồng mới'
                    : sp.isNocturnal
                      ? 'Ưa đêm'
                      : 'Ưa sáng'}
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
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="flex w-24 shrink-0 items-center gap-1.5 text-stone-600">
        {icon}
        <span>{label}</span>
      </span>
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
