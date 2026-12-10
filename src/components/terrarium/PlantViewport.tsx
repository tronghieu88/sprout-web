import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import type { PlantState } from 'floragen';
import { PlantSvg } from './PlantSvg';
import {
  TerrariumBase,
  TerrariumDefs,
  TerrariumGlassBack,
  TerrariumGlassFront,
} from './TerrariumPot';
import { P, VIEW_H, VIEW_W } from './iso';

interface PlantViewportProps {
  plant: PlantState;
}

const FIREFLIES = [
  { left: '12%', top: '30%', delay: '0s', size: 5, depth: 'far' },
  { left: '78%', top: '20%', delay: '1.2s', size: 4, depth: 'far' },
  { left: '44%', top: '10%', delay: '2.4s', size: 4, depth: 'far' },
  { left: '88%', top: '52%', delay: '3.1s', size: 6, depth: 'near' },
  { left: '6%', top: '60%', delay: '0.7s', size: 7, depth: 'near' },
  { left: '30%', top: '82%', delay: '1.9s', size: 6, depth: 'near' },
  { left: '64%', top: '88%', delay: '2.8s', size: 5, depth: 'near' },
] as const;

const RAY_OPACITY: Record<string, number> = {
  healthy: 1,
  normal: 0.85,
  stressed: 0.6,
  wilting: 0.4,
  dead: 0.2,
};

/** Parallax offset driven purely by CSS variables (no React re-render). */
const shift = (px: number, py: number): CSSProperties => ({
  transform: `translate3d(calc(var(--tx) * ${px}px), calc(var(--ty) * ${py}px), 0)`,
  willChange: 'transform',
});

/**
 * Pure presentation: renders a PlantState as a 2.5D isometric terrarium.
 *
 * Depth model:
 *  - The terrarium (base, soil, plant, glass) is ONE rigid SVG that tilts in 3D,
 *    so none of its parts can ever drift apart.
 *  - Only independent scenery (sky, rays, particles) gets its own parallax.
 */
export function PlantViewport({ plant }: PlantViewportProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [shaking, setShaking] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // Smoothed pointer tracking written straight to CSS variables.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cur = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    let raf = 0;

    const tick = () => {
      cur.x += (tgt.x - cur.x) * 0.1;
      cur.y += (tgt.y - cur.y) * 0.1;
      el.style.setProperty('--tx', cur.x.toFixed(4));
      el.style.setProperty('--ty', cur.y.toFixed(4));
      if (Math.abs(tgt.x - cur.x) > 0.001 || Math.abs(tgt.y - cur.y) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tgt.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      tgt.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      kick();
    };
    const onLeave = () => {
      tgt.x = 0;
      tgt.y = 0;
      kick();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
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

  const onPlantKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      interact();
    }
  };

  const [bx, by] = P(0, 0, 0);

  return (
    <div
      ref={stageRef}
      className="relative mx-auto w-full max-w-md select-none overflow-hidden rounded-3xl shadow-lg ring-1 ring-emerald-900/10"
      style={
        {
          '--tx': 0,
          '--ty': 0,
          aspectRatio: `${VIEW_W} / ${VIEW_H}`,
          perspective: '1100px',
          background: 'linear-gradient(180deg, #fff8e3 0%, #e6f5dc 55%, #cdebd9 100%)',
        } as CSSProperties
      }
    >
      {/* Far scenery: sun rays */}
      <div className="absolute inset-0" style={shift(-10, -5)}>
        <div
          className="sun-rays absolute -top-12 left-[18%] h-[130%] w-[60%]"
          style={{ opacity: RAY_OPACITY[plant.healthStatus] ?? 1 }}
        />
      </div>

      {/* Far particles */}
      <div className="absolute inset-0" style={shift(-16, -9)}>
        {FIREFLIES.filter((f) => f.depth === 'far').map((f, i) => (
          <span
            key={i}
            className="firefly absolute rounded-full bg-amber-200"
            style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDelay: f.delay }}
          />
        ))}
      </div>

      {/* The rigid terrarium: tilts as a single object */}
      <div
        className="absolute inset-0"
        style={{
          transform: 'rotateX(calc(var(--ty) * -6deg)) rotateY(calc(var(--tx) * 8deg))',
          transformOrigin: '50% 62%',
          willChange: 'transform',
        }}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full"
          role="img"
          aria-label={`Terrarium with a ${plant.growthStage} plant, health ${plant.healthStatus}`}
        >
          <TerrariumDefs />
          <TerrariumBase />
          <TerrariumGlassBack />

          <g transform={`translate(${bx} ${by})`}>
            <g
              className={`plant-hit ${shaking ? 'plant-shake' : 'plant-sway'}`}
              role="button"
              tabIndex={0}
              aria-label="Inspect plant"
              onClick={interact}
              onKeyDown={onPlantKey}
            >
              <rect x={-70} y={-190} width={140} height={210} fill="transparent" />
              <PlantSvg
                growthStage={plant.growthStage}
                healthStatus={plant.healthStatus}
                growthProgress={plant.growthProgress}
              />
            </g>
          </g>

          <TerrariumGlassFront />
        </svg>
      </div>

      {/* Near particles (in front, move the most) */}
      <div className="pointer-events-none absolute inset-0" style={shift(22, 12)}>
        {FIREFLIES.filter((f) => f.depth === 'near').map((f, i) => (
          <span
            key={i}
            className="firefly absolute rounded-full bg-amber-100"
            style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDelay: f.delay }}
          />
        ))}
      </div>

      {/* Vignette keeps the focus on the terrarium */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl"
        style={{ boxShadow: 'inset 0 0 60px rgba(30, 80, 50, 0.12)' }}
      />

      {showInfo && (
        <div
          className="absolute bottom-3 left-1/2 w-[86%] -translate-x-1/2 rounded-2xl border border-emerald-200 bg-white/90 p-3 text-xs shadow-lg backdrop-blur"
          role="status"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold capitalize text-emerald-900">
              {plant.growthStage} · {plant.healthStatus}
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
          <Stat label="Growth" value={plant.growthProgress} color="bg-lime-500" />
          <Stat label="Health" value={plant.health} color="bg-emerald-500" />
          <Stat label="Energy" value={plant.internalEnergy} color="bg-amber-400" />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="mb-1 flex items-center gap-2 last:mb-0">
      <span className="w-12 text-stone-600">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </div>
      <span className="w-8 text-right tabular-nums text-stone-700">{v.toFixed(0)}</span>
    </div>
  );
}
