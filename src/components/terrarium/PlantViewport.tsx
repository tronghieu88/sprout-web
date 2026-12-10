import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import type { CareAction, PlantState } from 'floragen';
import type { AtmosphereState, TimeOfDay } from '@/services/browserEnv';
import type { PotStyle } from '@/store/settingsStore';
import { PlantSvg } from './PlantSvg';
import { CeramicPot, TerrariumDefs } from './TerrariumPot';
import { P, VIEW_H, VIEW_W, Z_SOIL_TOP } from './iso';

interface PlantViewportProps {
  plant: PlantState;
  soilMoisture: number;
  atmosphere: AtmosphereState;
  potStyle: PotStyle;
  lightLevel: number;
  isRestingCycle: boolean;
  careEffect: CareAction | null;
}

const FIREFLIES = [
  { left: '12%', top: '26%', delay: '0s', size: 5, depth: 'far' },
  { left: '78%', top: '18%', delay: '1.2s', size: 4, depth: 'far' },
  { left: '44%', top: '10%', delay: '2.4s', size: 4, depth: 'far' },
  { left: '88%', top: '48%', delay: '3.1s', size: 6, depth: 'near' },
  { left: '7%', top: '56%', delay: '0.7s', size: 7, depth: 'near' },
  { left: '28%', top: '84%', delay: '1.9s', size: 5, depth: 'near' },
] as const;

const WATER_DROPS = [
  { left: '40%', delay: '0ms' },
  { left: '47%', delay: '90ms' },
  { left: '53%', delay: '160ms' },
  { left: '58%', delay: '50ms' },
  { left: '44%', delay: '230ms' },
];

const SKY_GRADIENTS: Record<TimeOfDay, string> = {
  dawn: 'linear-gradient(180deg, #fde6c4 0%, #f9dec9 48%, #d7ebd8 100%)',
  day: 'linear-gradient(180deg, #fff8e3 0%, #eaf6e0 56%, #d2edd9 100%)',
  dusk: 'linear-gradient(180deg, #f8cda8 0%, #e9b8a6 52%, #b9c9be 100%)',
  night: 'linear-gradient(180deg, #132238 0%, #1c3547 55%, #1d3d36 100%)',
};

const shift = (px: number, py: number): CSSProperties => ({
  transform: `translate3d(calc(var(--tx) * ${px}px), calc(var(--ty) * ${py}px), 0)`,
  willChange: 'transform',
});

function getPlantMotionClass(
  shaking: boolean,
  healthStatus: PlantState['healthStatus'],
  isRestingCycle: boolean
): string {
  if (shaking) return 'plant-shake';
  if (healthStatus === 'wilting' || healthStatus === 'dead') return 'plant-still';
  if (healthStatus === 'stressed') return 'plant-stressed';
  if (isRestingCycle) return 'plant-rest';
  return 'plant-sway';
}

/**
 * Pure presentation: renders a PlantState inside a 2.5D tapered ceramic pot
 * with dynamic browser-driven atmosphere (time of day, solar angle, shadows),
 * biological plant motion rules, care feedback effects, and drag-to-tilt.
 */
export function PlantViewport({
  plant,
  soilMoisture,
  atmosphere,
  potStyle,
  lightLevel,
  isRestingCycle,
  careEffect,
}: PlantViewportProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragDistRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // Drag-to-tilt with spring-back smoothing written directly to CSS variables.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cur = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    const start = { x: 0, y: 0 };
    let activePointerId: number | null = null;
    let raf = 0;

    const tick = () => {
      const ease = activePointerId !== null ? 0.18 : 0.1;
      cur.x += (tgt.x - cur.x) * ease;
      cur.y += (tgt.y - cur.y) * ease;
      el.style.setProperty('--tx', cur.x.toFixed(4));
      el.style.setProperty('--ty', cur.y.toFixed(4));
      if (Math.abs(tgt.x - cur.x) > 0.001 || Math.abs(tgt.y - cur.y) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const kick = () => {
      if (!raf && !reduceMotion) raf = requestAnimationFrame(tick);
    };

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      activePointerId = e.pointerId;
      start.x = e.clientX;
      start.y = e.clientY;
      dragDistRef.current = 0;
      setDragging(true);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    };

    const onMove = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      dragDistRef.current = Math.max(dragDistRef.current, Math.hypot(dx, dy));

      if (!reduceMotion) {
        tgt.x = Math.max(-1, Math.min(1, dx / 130));
        tgt.y = Math.max(-1, Math.min(1, dy / 130));
        kick();
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;
      setDragging(false);
      tgt.x = 0;
      tgt.y = 0;
      kick();
      try {
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!showInfo) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setShowInfo(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showInfo]);

  const interact = useCallback(() => {
    setShaking(true);
    setShowInfo(true);
    window.setTimeout(() => setShaking(false), 750);
  }, []);

  const onPlantClick = useCallback(() => {
    if (dragDistRef.current >= 6) return;
    interact();
  }, [interact]);

  const onPlantKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      interact();
    }
  };

  const [bx, by] = P(0, 0, Z_SOIL_TOP);
  const effectiveTimeOfDay: TimeOfDay =
    lightLevel <= 18 ? 'night' : atmosphere.timeOfDay;
  const isNightScene = effectiveTimeOfDay === 'night';
  const rayOpacity = isNightScene
    ? 0
    : Math.max(0.1, Math.min(1, lightLevel / 90));
  const motionClass = getPlantMotionClass(
    shaking,
    plant.healthStatus,
    isRestingCycle
  );

  return (
    <div
      ref={stageRef}
      className={`relative mx-auto w-full max-w-lg select-none touch-none overflow-hidden rounded-3xl shadow-lg ring-1 ring-emerald-900/10 transition-colors duration-700 ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={
        {
          '--tx': 0,
          '--ty': 0,
          aspectRatio: `${VIEW_W} / ${VIEW_H}`,
          perspective: '1100px',
          background: SKY_GRADIENTS[effectiveTimeOfDay],
        } as CSSProperties
      }
    >
      {/* Dynamic sun rays rotated by local solar angle */}
      <div className="pointer-events-none absolute inset-0" style={shift(-12, -6)}>
        <div
          className="sun-rays absolute -top-16 left-[18%] h-[140%] w-[64%] transition-all duration-700"
          style={{
            opacity: rayOpacity,
            transform: `rotate(${atmosphere.sunAngleDeg}deg)`,
          }}
        />
      </div>

      {/* Subtle moon crescent at night */}
      {isNightScene && (
        <div
          className="pointer-events-none absolute right-8 top-7 h-9 w-9 rounded-full bg-amber-100/80 shadow-[0_0_24px_4px_rgba(254,243,199,0.35)]"
          style={shift(-8, -4)}
        />
      )}

      {/* Far particles (brighter fireflies at night) */}
      <div className="pointer-events-none absolute inset-0" style={shift(-18, -10)}>
        {FIREFLIES.filter((f) => f.depth === 'far').map((f, i) => (
          <span
            key={i}
            className={`firefly absolute rounded-full ${
              isNightScene ? 'bg-lime-200' : 'bg-amber-200'
            }`}
            style={{
              left: f.left,
              top: f.top,
              width: isNightScene ? f.size + 1 : f.size,
              height: isNightScene ? f.size + 1 : f.size,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Rigid 2.5D ceramic pot + plant */}
      <div
        className="absolute inset-0"
        style={{
          transform: 'rotateX(calc(var(--ty) * -10deg)) rotateY(calc(var(--tx) * 14deg))',
          transformOrigin: '50% 60%',
          willChange: 'transform',
        }}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full"
          role="img"
          aria-label={`Ceramic planter with a ${plant.speciesId} (${plant.growthStage}, ${plant.healthStatus})`}
        >
          <TerrariumDefs potStyle={potStyle} />
          <CeramicPot
            potStyle={potStyle}
            shadowOffsetX={atmosphere.shadowOffsetX}
            soilMoisture={careEffect === 'water' ? Math.max(soilMoisture, 85) : soilMoisture}
          />

          <g transform={`translate(${bx} ${by})`}>
            <g
              className={`plant-hit ${motionClass}`}
              role="button"
              tabIndex={0}
              aria-label="Inspect plant"
              onClick={onPlantClick}
              onKeyDown={onPlantKey}
            >
              <rect x={-70} y={-180} width={140} height={200} fill="transparent" />
              <PlantSvg
                speciesId={plant.speciesId}
                growthStage={plant.growthStage}
                healthStatus={plant.healthStatus}
                growthProgress={plant.growthProgress}
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Care feedback particles (water droplets / fertilizer sparkles) */}
      {careEffect === 'water' && (
        <div className="pointer-events-none absolute inset-0">
          {WATER_DROPS.map((drop, i) => (
            <span
              key={i}
              className="water-drop absolute top-[18%] h-3.5 w-2 rounded-full bg-sky-400/85"
              style={{ left: drop.left, animationDelay: drop.delay }}
            />
          ))}
        </div>
      )}
      {(careEffect === 'fertilize' || careEffect === 'super_fertilize') && (
        <div className="pointer-events-none absolute inset-0">
          {WATER_DROPS.map((drop, i) => (
            <span
              key={i}
              className="sparkle-rise absolute bottom-[42%] h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_10px_2px_rgba(252,211,77,0.9)]"
              style={{ left: drop.left, animationDelay: drop.delay }}
            />
          ))}
        </div>
      )}

      {/* Near particles */}
      <div className="pointer-events-none absolute inset-0" style={shift(24, 14)}>
        {FIREFLIES.filter((f) => f.depth === 'near').map((f, i) => (
          <span
            key={i}
            className={`firefly absolute rounded-full ${
              isNightScene ? 'bg-emerald-200' : 'bg-amber-100'
            }`}
            style={{
              left: f.left,
              top: f.top,
              width: isNightScene ? f.size + 1 : f.size,
              height: isNightScene ? f.size + 1 : f.size,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Top-left subtle time-of-day badge */}
      <div
        className={`pointer-events-none absolute left-3.5 top-3.5 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur ${
          isNightScene
            ? 'bg-slate-900/55 text-sky-100'
            : 'bg-white/65 text-stone-700'
        }`}
      >
        {effectiveTimeOfDay === 'dawn' && '🌅 Dawn'}
        {effectiveTimeOfDay === 'day' && '☀️ Day'}
        {effectiveTimeOfDay === 'dusk' && '🌇 Dusk'}
        {effectiveTimeOfDay === 'night' && '🌙 Night'}
        {isRestingCycle ? ' · Resting' : ''}
      </div>

      {/* Subtle vignette */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl"
        style={{
          boxShadow: isNightScene
            ? 'inset 0 0 70px rgba(4, 12, 24, 0.45)'
            : 'inset 0 0 60px rgba(30, 80, 50, 0.12)',
        }}
      />

      {showInfo && (
        <div
          className="absolute bottom-3 left-1/2 w-[86%] -translate-x-1/2 rounded-2xl border border-emerald-200 bg-white/92 p-3 text-xs text-stone-800 shadow-lg backdrop-blur"
          role="status"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold capitalize text-emerald-900">
              {plant.speciesId} · {plant.growthStage} ({plant.healthStatus})
            </span>
            <button
              type="button"
              className="rounded px-1 text-stone-500 hover:bg-stone-100"
              onClick={() => setShowInfo(false)}
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <Stat label="Phát triển" value={plant.growthProgress} color="bg-lime-500" />
          <Stat label="Sức khỏe" value={plant.health} color="bg-emerald-500" />
          <Stat label="Độ tươi" value={plant.turgor} color="bg-teal-400" />
          <Stat label="Độ ẩm đất" value={soilMoisture} color="bg-sky-400" />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="mb-1 flex items-center gap-2 last:mb-0">
      <span className="w-16 text-stone-600">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </div>
      <span className="w-8 text-right tabular-nums text-stone-700">{v.toFixed(0)}</span>
    </div>
  );
}
