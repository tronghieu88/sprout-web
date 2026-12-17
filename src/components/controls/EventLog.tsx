import type { SimulationEvent } from 'floragen';
import { ScrollText, Sprout } from 'lucide-react';

interface EventLogProps {
  events: SimulationEvent[];
  deathReason?: string | null;
}

const EVENT_LABELS: Record<SimulationEvent['type'], string> = {
  germinated: 'Hạt giống đã nảy mầm',
  flowered: 'Cây bắt đầu ra hoa',
  growth_stage_changed: 'Chuyển giai đoạn phát triển',
  health_changed: 'Thay đổi trạng thái sức khỏe',
  stress_started: 'Cây bắt đầu bị stress',
  stress_ended: 'Cây đã hết stress',
  wilting_started: 'Cây đang bị héo',
  recovered: 'Cây đã hồi phục',
  seed_produced: 'Cây tạo ra hạt giống mới',
  emergency_seed_produced: 'Tạo hạt giống khẩn cấp',
  died: 'Cây đã héo chết',
};

const EVENT_DOT: Record<SimulationEvent['type'], string> = {
  germinated: 'bg-lime-500',
  flowered: 'bg-pink-400',
  growth_stage_changed: 'bg-emerald-500',
  health_changed: 'bg-sky-400',
  stress_started: 'bg-amber-400',
  stress_ended: 'bg-emerald-400',
  wilting_started: 'bg-orange-500',
  recovered: 'bg-emerald-500',
  seed_produced: 'bg-amber-500',
  emergency_seed_produced: 'bg-rose-400',
  died: 'bg-stone-500',
};

export function EventLog({ events, deathReason }: EventLogProps) {
  return (
    <section className="flex flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm text-left">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
          <ScrollText className="h-3.5 w-3.5 text-emerald-700" />
          Nhật ký sự kiện
        </h2>
        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium tabular-nums text-stone-500">
          {events.length}
        </span>
      </div>

      {events.length === 0 ? (
        <div className="flex h-36 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-4 text-center">
          <Sprout className="h-5 w-5 text-stone-300" />
          <p className="text-xs font-medium text-stone-500">
            Chưa có sự kiện nào
          </p>
          <p className="text-[11px] text-stone-400">
            Các cột mốc nảy mầm, ra hoa hoặc thay đổi sức khỏe sẽ hiện tại đây.
          </p>
        </div>
      ) : (
        <ul className="h-44 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {events.map((ev, idx) => (
            <li
              key={`${ev.timestamp}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg bg-stone-50 px-2.5 py-1.5 text-stone-700"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    EVENT_DOT[ev.type] ?? 'bg-stone-400'
                  }`}
                />
                <span className="truncate">
                  {ev.type === 'died' && deathReason
                    ? `Cây đã héo chết (${deathReason})`
                    : (EVENT_LABELS[ev.type] ?? ev.type)}
                </span>
              </span>
              <span className="shrink-0 text-[10px] tabular-nums text-stone-400">
                {new Date(ev.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
