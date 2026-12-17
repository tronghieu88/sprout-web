import type { TimeOfDay } from '@/services/browserEnv';
import type { WeatherType } from '@/services/weather';

interface WindowBackdropProps {
  timeOfDay: TimeOfDay;
  weather: WeatherType;
}

const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [44, 48, 1.4],
  [98, 34, 1.1],
  [148, 68, 1.6],
  [212, 42, 1.2],
  [264, 54, 1.4],
  [318, 38, 1.5],
  [358, 86, 1.1],
  [72, 108, 1.2],
  [292, 102, 1.2],
];

export function WindowBackdrop({ timeOfDay, weather }: WindowBackdropProps) {
  const isNight = timeOfDay === 'night';
  const isDuskOrDawn = timeOfDay === 'dawn' || timeOfDay === 'dusk';

  const ledgeTop = isNight ? '#4e5954' : isDuskOrDawn ? '#cbb9a4' : '#d8ccb8';
  const ledgeMid = isNight ? '#3b4440' : isDuskOrDawn ? '#ad9b86' : '#bfb19b';
  const ledgeEdge = isNight ? '#2b332f' : isDuskOrDawn ? '#8d7c68' : '#a1937d';
  const ledgeHighlight = isNight ? '#68756f' : '#ede4d5';

  const hillFar = isNight
    ? '#1a3432'
    : weather === 'rainy'
      ? '#88a19c'
      : isDuskOrDawn
        ? '#b3a396'
        : '#a5cbb0';
  const hillMid = isNight
    ? '#142926'
    : weather === 'rainy'
      ? '#738e88'
      : isDuskOrDawn
        ? '#978e80'
        : '#88b896';
  const bushNear = isNight ? '#0f211e' : weather === 'rainy' ? '#5e7a72' : '#6ea17c';

  return (
    <svg
      viewBox="0 0 400 440"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Night stars across the open sky */}
      {isNight && weather !== 'rainy' && weather !== 'cloudy' && (
        <g fill="#fef3c7">
          {STARS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} opacity={0.78} />
          ))}
        </g>
      )}

      {/* Open-air rolling hills */}
      <path
        d="M-20 318 Q 85 236 195 275 T 420 256 L 420 326 L -20 326 Z"
        fill={hillFar}
        opacity={0.76}
      />
      <path
        d="M-20 320 Q 115 268 235 294 T 420 280 L 420 326 L -20 326 Z"
        fill={hillMid}
        opacity={0.86}
      />

      {/* Soft distant garden foliage silhouettes behind the ledge */}
      <g fill={bushNear} opacity={0.75}>
        <circle cx={26} cy={314} r={24} />
        <circle cx={58} cy={318} r={18} />
        <circle cx={348} cy={318} r={20} />
        <circle cx={380} cy={312} r={26} />
      </g>

      {/* Outdoor garden stone/timber terrace ledge */}
      <defs>
        <linearGradient id="ledge-depth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ledgeMid} />
          <stop offset="0.28" stopColor={ledgeTop} />
          <stop offset="1" stopColor={ledgeTop} />
        </linearGradient>
      </defs>
      <polygon points="0,316 400,316 400,408 0,408" fill="url(#ledge-depth)" />
      {/* Subtle horizontal stone/timber surface lines */}
      <line x1={0} y1={316} x2={400} y2={316} stroke={ledgeHighlight} strokeWidth={1.6} opacity={0.55} />
      <line x1={28} y1={352} x2={120} y2={352} stroke={ledgeEdge} strokeWidth={1} opacity={0.18} />
      <line x1={270} y1={374} x2={372} y2={374} stroke={ledgeEdge} strokeWidth={1} opacity={0.18} />

      {/* Tiny outdoor grass blades along the back edge of the ledge */}
      <g stroke={bushNear} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.85}>
        <path d="M24 318 q-2 -8 -5 -12 M27 318 q1 -10 2 -14 M30 318 q3 -7 5 -10" />
        <path d="M366 318 q-2 -7 -4 -11 M369 318 q0 -9 1 -13 M372 318 q2 -7 5 -10" />
      </g>

      {/* Front thickness of the outdoor ledge */}
      <rect x={0} y={406} width={400} height={14} fill={ledgeMid} />
      <rect x={0} y={420} width={400} height={20} fill={ledgeEdge} />
      <line x1={0} y1={406} x2={400} y2={406} stroke={ledgeHighlight} strokeWidth={2} opacity={0.75} />
    </svg>
  );
}
