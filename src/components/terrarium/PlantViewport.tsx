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
import { CeramicPot, TerrariumDefs } from './TerrariumPot';
import { P, VIEW_H, VIEW_W, Z_SOIL_TOP } from './iso';

interface PlantViewportProps {
  plant: PlantState;
}

const FIREFLIES = [
  { left: '12%', top: '26%', delay: '0s', size: 5, depth: 'far' },
  { left: '78%', top: '18%', delay: '1.2s', size: 4, depth: 'far' },
  { left: '44%', top: '10%', delay: '2.4s', size: 4, depth: 'far' },
  { left: '88%', top: '48%', delay: '3.1s', size: 6, depth: 'near' },
  { left: '7%', top: '56%', delay: '0.7s', size: 7, depth: 'near' },
  { left: '28%', top: '84%', delay: '1.9s', size: 5, depth: 'near' },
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
 * Pure presentation: renders a PlantState inside a 2.5D cutaway ceramic pot.
 *
 * Interaction model:
 *  - Stationary by default (no passive hover jitter).
 *  - Press & drag anywhere on the viewport to smoothly tilt the rigid 2.5D pot;
 *    releasing springs back to rest.
 *  - Quick click (< 6px drag) on the plant shakes leaves and opens the stat card.
 */
export function PlantViewport({ plant }: PlantViewportProps) {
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
      // Ignore clicks on buttons inside the info card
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

  return (
    <div
      ref={stageRef}
      className={`relative mx-auto w-full max-w-md select-none touch-none overflow-hidden rounded-3xl shadow-lg ring-1 ring-emerald-900/10 ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={
        {
          '--tx': 0,
          '--ty': 0,
          aspectRatio: `${VIEW_W} / ${VIEW_H}`,
          perspective: '1100px',
          background: 'linear-gradient(180deg, #fff8e3 0%, #eaf6e0 56%, #d2edd9 100%)',
        } as CSSProperties
      }
    >
      {/* Far scenery: sun rays */}
      <div className="pointer-events-none absolute inset-0" style={shift(-12, -6)}>
        <div
          className="sun-rays absolute -top-12 left-[18%] h-[130%] w-[60%]"
          style={{ opacity: RAY_OPACITY[plant.healthStatus] ?? 1 }}
        />
      </div>

      {/* Far particles */}
      <div className="pointer-events-none absolute inset-0" style={shift(-18, -10)}>
        {FIREFLIES.filter((f) => f.depth === 'far').map((f, i) => (
          <span
            key={i}
            className="firefly absolute rounded-full bg-amber-200"
            style={{
              left: f.left,
              top: f.top,
              width: f.size,
              height: f.size,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Rigid 2.5D planter + soil + roots + plant */}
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
          aria-label={`Ceramic cutaway planter with a ${plant.growthStage} plant, health ${plant.healthStatus}`}
        >
          <TerrariumDefs />
          <CeramicPot />

          <g transform={`translate(${bx} ${by})`}>
            <g
              className={`plant-hit ${shaking ? 'plant-shake' : 'plant-sway'}`}
              role="button"
              tabIndex={0}
              aria-label="Inspect plant"
              onClick={onPlantClick}
              onKeyDown={onPlantKey}
            >
              <rect x={-70} y={-180} width={140} height={200} fill="transparent" />
              <PlantSvg
                growthStage={plant.growthStage}
                healthStatus={plant.healthStatus}
                growthProgress={plant.growthProgress}
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Near particles */}
      <div className="pointer-events-none absolute inset-0" style={shift(24, 14)}>
        {FIREFLIES.filter((f) => f.depth === 'near').map((f, i) => (
          <span
            key={i}
            className="firefly absolute rounded-full bg-amber-100"
            style={{
              left: f.left,
              top: f.top,
              width: f.size,
              height: f.size,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Subtle vignette */}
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
