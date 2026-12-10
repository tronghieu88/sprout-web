import {
  GLASS_A,
  PLINTH_A,
  P,
  SOIL_A,
  Z_BOTTOM,
  Z_GLASS_TOP,
  Z_PLINTH_BOTTOM,
  corners,
  faceBackLeft,
  faceBackRight,
  faceFrontLeft,
  faceFrontRight,
  faceTop,
  onFrontLeft,
  onFrontRight,
  pts,
} from './iso';

/* ------------------------------------------------------------------ */
/* Shared gradients / clip paths                                       */
/* ------------------------------------------------------------------ */

export function TerrariumDefs() {
  return (
    <defs>
      <linearGradient id="tg-glass-l" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.26" />
        <stop offset="1" stopColor="#bfece4" stopOpacity="0.07" />
      </linearGradient>
      <linearGradient id="tg-glass-r" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
        <stop offset="1" stopColor="#9fdcd0" stopOpacity="0.1" />
      </linearGradient>
      <linearGradient id="tg-glass-back" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9f5ef" stopOpacity="0.1" />
        <stop offset="1" stopColor="#a9ddd2" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="tg-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.34" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="tg-moss" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0" stopColor="#8fc468" />
        <stop offset="0.6" stopColor="#6f9f4c" />
        <stop offset="1" stopColor="#557f3a" />
      </radialGradient>
      <linearGradient id="tg-plinth-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c28a52" />
        <stop offset="1" stopColor="#a8723f" />
      </linearGradient>
      <linearGradient id="tg-soil-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.28" />
      </linearGradient>
      <radialGradient id="tg-rock" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#d6d3cc" />
        <stop offset="1" stopColor="#8d8a84" />
      </radialGradient>
      <filter id="tg-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="9" />
      </filter>
      <clipPath id="tg-clip-fl">
        <polygon points={faceFrontLeft(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} />
      </clipPath>
      <clipPath id="tg-clip-fr">
        <polygon points={faceFrontRight(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} />
      </clipPath>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Base: shadow, wooden plinth, soil cross-section, mossy surface      */
/* ------------------------------------------------------------------ */

interface Layer {
  zt: number;
  zb: number;
  left: string;
  right: string;
}

const LAYERS: Layer[] = [
  { zt: 0, zb: -0.34, left: '#84603f', right: '#654528' }, // topsoil
  { zt: -0.34, zb: -0.46, left: '#4d4843', right: '#37332f' }, // charcoal
  { zt: -0.46, zb: -0.68, left: '#dccb9f', right: '#bba978' }, // sand
  { zt: -0.68, zb: Z_BOTTOM, left: '#aaa095', right: '#8b8278' }, // pebbles
];

// [u, v, rx, ry, color] — v is the relative depth inside the pebble layer.
const PEBBLES: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [0.08, 0.5, 6, 4, '#c3bab0'],
  [0.2, 0.42, 5, 3.4, '#8b8277'],
  [0.33, 0.58, 7.5, 4.4, '#d0c7ba'],
  [0.47, 0.45, 5.5, 3.6, '#988f84'],
  [0.6, 0.57, 7, 4.2, '#bbb2a5'],
  [0.74, 0.44, 5, 3.4, '#7f776c'],
  [0.87, 0.56, 6.5, 4, '#c7beb1'],
];

const SAND_GRAINS: ReadonlyArray<readonly [number, number]> = [
  [0.12, 0.5],
  [0.27, 0.3],
  [0.4, 0.65],
  [0.55, 0.4],
  [0.7, 0.62],
  [0.83, 0.35],
  [0.94, 0.55],
];

const CLUMPS: ReadonlyArray<readonly [number, number, number]> = [
  [-0.6, -0.5, 17],
  [0.55, -0.6, 13],
  [-0.55, 0.55, 15],
  [0.62, 0.5, 19],
  [0.1, 0.72, 11],
  [-0.82, 0.05, 12],
  [0.85, -0.1, 10],
  [0.0, -0.78, 14],
  [-0.3, -0.25, 9],
  [0.32, 0.3, 9],
];

const TUFTS: ReadonlyArray<readonly [number, number]> = [
  [-0.7, -0.15],
  [0.4, -0.7],
  [0.7, 0.2],
  [-0.35, 0.75],
];

export function TerrariumBase() {
  const [sx, sy] = P(0.08, 0.1, Z_PLINTH_BOTTOM);

  return (
    <g>
      {/* Ground shadow */}
      <ellipse cx={sx + 12} cy={sy + 4} rx={178} ry={66} fill="#1c3a2c" opacity={0.28} filter="url(#tg-blur)" />

      {/* Wooden plinth */}
      <polygon points={faceFrontLeft(PLINTH_A, Z_BOTTOM, Z_PLINTH_BOTTOM)} fill="#8d5b32" />
      <polygon points={faceFrontRight(PLINTH_A, Z_BOTTOM, Z_PLINTH_BOTTOM)} fill="#6c4325" />
      <polygon points={faceTop(PLINTH_A, Z_BOTTOM)} fill="url(#tg-plinth-top)" stroke="#8d5b32" strokeWidth={1} />
      <polyline
        points={pts(
          corners(PLINTH_A, Z_BOTTOM).left,
          corners(PLINTH_A, Z_BOTTOM).front,
          corners(PLINTH_A, Z_BOTTOM).right
        )}
        fill="none"
        stroke="#e0b283"
        strokeWidth={1.5}
        opacity={0.8}
      />

      {/* Soil cross-section layers (visible through the glass) */}
      {LAYERS.map((l, i) => (
        <g key={i}>
          <polygon points={faceFrontLeft(SOIL_A, l.zt, l.zb)} fill={l.left} />
          <polygon points={faceFrontRight(SOIL_A, l.zt, l.zb)} fill={l.right} />
        </g>
      ))}

      {/* Sand grains */}
      {SAND_GRAINS.map(([u, v], i) => {
        const z = -0.46 + v * -0.22;
        const [lx, ly] = onFrontLeft(SOIL_A, u, z);
        const [rx, ry] = onFrontRight(SOIL_A, u, z);
        return (
          <g key={i} fill="#a8956a" opacity={0.7}>
            <circle cx={lx} cy={ly} r={1.1} />
            <circle cx={rx} cy={ry} r={1.1} />
          </g>
        );
      })}

      {/* Drainage pebbles, skewed to match each face plane */}
      {PEBBLES.map(([u, v, prx, pry, color], i) => {
        const z = -0.68 + v * -0.22;
        const [lx, ly] = onFrontLeft(SOIL_A, u, z);
        const [rx, ry] = onFrontRight(SOIL_A, 1 - u, z);
        return (
          <g key={i}>
            <ellipse
              cx={0}
              cy={0}
              rx={prx}
              ry={pry}
              fill={color}
              stroke="#6d655b"
              strokeWidth={0.6}
              transform={`translate(${lx} ${ly}) skewY(30)`}
            />
            <ellipse
              cx={0}
              cy={0}
              rx={prx * 0.95}
              ry={pry * 0.95}
              fill={color}
              stroke="#5a534a"
              strokeWidth={0.6}
              transform={`translate(${rx} ${ry}) skewY(-30)`}
            />
          </g>
        );
      })}

      {/* Layer separators + ambient shading */}
      {LAYERS.slice(1).map((l, i) => (
        <polyline
          key={i}
          points={pts(
            P(-SOIL_A, SOIL_A, l.zt),
            P(SOIL_A, SOIL_A, l.zt),
            P(SOIL_A, -SOIL_A, l.zt)
          )}
          fill="none"
          stroke="#000"
          strokeOpacity={0.18}
          strokeWidth={1}
        />
      ))}
      <polygon points={faceFrontLeft(SOIL_A, 0, Z_BOTTOM)} fill="url(#tg-soil-shade)" />
      <polygon points={faceFrontRight(SOIL_A, 0, Z_BOTTOM)} fill="url(#tg-soil-shade)" />

      {/* Mossy surface */}
      <polygon points={faceTop(SOIL_A, 0)} fill="url(#tg-moss)" stroke="#4a7133" strokeWidth={1.5} strokeLinejoin="round" />

      {CLUMPS.map(([x, y, r], i) => {
        const [cx, cy] = P(x, y, 0);
        return (
          <g key={i}>
            <ellipse cx={cx} cy={cy + 1.5} rx={r} ry={r * 0.5} fill="#4a7133" opacity={0.45} />
            <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.5} fill={i % 2 ? '#9bd075' : '#86bb5f'} opacity={0.85} />
            <ellipse cx={cx - r * 0.2} cy={cy - r * 0.12} rx={r * 0.55} ry={r * 0.26} fill="#b4e08e" opacity={0.7} />
          </g>
        );
      })}

      {/* Dirt patch for the seedling */}
      <ellipse cx={P(0, 0, 0)[0]} cy={P(0, 0, 0)[1] + 1} rx={36} ry={18} fill="#5e4129" opacity={0.9} />
      <ellipse cx={P(0, 0, 0)[0]} cy={P(0, 0, 0)[1]} rx={30} ry={15} fill="#7a5636" />

      {/* Grass tufts */}
      {TUFTS.map(([x, y], i) => {
        const [tx, ty] = P(x, y, 0);
        return (
          <g key={i} stroke="#5f9a3e" strokeWidth={1.6} strokeLinecap="round" fill="none">
            <path d={`M${tx - 3} ${ty} q-1 -8 -4 -12`} />
            <path d={`M${tx} ${ty} q0 -10 1 -15`} />
            <path d={`M${tx + 3} ${ty} q2 -8 5 -11`} />
          </g>
        );
      })}

      {/* Rocks */}
      {(
        [
          [0.6, -0.35, 14],
          [-0.66, 0.4, 10],
        ] as const
      ).map(([x, y, r], i) => {
        const [rx, ry] = P(x, y, 0);
        return (
          <g key={i}>
            <ellipse cx={rx + 3} cy={ry + 2} rx={r * 1.1} ry={r * 0.5} fill="#000" opacity={0.22} />
            <ellipse cx={rx} cy={ry - r * 0.35} rx={r} ry={r * 0.75} fill="url(#tg-rock)" stroke="#6f6c66" strokeWidth={0.8} />
            <ellipse cx={rx - r * 0.3} cy={ry - r * 0.65} rx={r * 0.35} ry={r * 0.2} fill="#fff" opacity={0.35} />
          </g>
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Glass: back panes (behind plant) and front panes (in front)         */
/* ------------------------------------------------------------------ */

export function TerrariumGlassBack() {
  const top = corners(GLASS_A, Z_GLASS_TOP);
  const bot = corners(GLASS_A, Z_BOTTOM);
  return (
    <g pointerEvents="none">
      <polygon points={faceBackLeft(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} fill="url(#tg-glass-back)" />
      <polygon points={faceBackRight(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} fill="url(#tg-glass-back)" />
      <polyline
        points={pts(top.left, top.back, top.right)}
        fill="none"
        stroke="#7cc4b7"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <line x1={top.back[0]} y1={top.back[1]} x2={bot.back[0]} y2={bot.back[1]} stroke="#8fd0c4" strokeWidth={2} opacity={0.8} />
    </g>
  );
}

const DROPLETS_L: ReadonlyArray<readonly [number, number, number]> = [
  [90, 160, 2.2],
  [120, 232, 1.6],
  [150, 205, 2.6],
  [172, 305, 1.8],
  [82, 268, 1.4],
  [138, 140, 1.6],
];
const DROPLETS_R: ReadonlyArray<readonly [number, number, number]> = [
  [250, 205, 2.2],
  [290, 262, 1.8],
  [230, 335, 2.4],
  [312, 195, 1.5],
  [268, 156, 1.8],
];

export function TerrariumGlassFront() {
  const top = corners(GLASS_A, Z_GLASS_TOP);
  const bot = corners(GLASS_A, Z_BOTTOM);
  const inner = corners(GLASS_A - 0.045, Z_GLASS_TOP);

  return (
    <g pointerEvents="none">
      <polygon points={faceFrontLeft(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} fill="url(#tg-glass-l)" />
      <polygon points={faceFrontRight(GLASS_A, Z_GLASS_TOP, Z_BOTTOM)} fill="url(#tg-glass-r)" />

      {/* Moving sheen, always clipped to its glass face so it never detaches */}
      <g clipPath="url(#tg-clip-fl)">
        <g style={{ transform: 'translateX(calc(var(--tx, 0) * 38px))' }}>
          <polygon points="92,60 128,60 84,360 48,360" fill="url(#tg-sheen)" />
          <polygon points="140,60 150,60 106,360 96,360" fill="url(#tg-sheen)" opacity={0.7} />
        </g>
      </g>
      <g clipPath="url(#tg-clip-fr)">
        <g style={{ transform: 'translateX(calc(var(--tx, 0) * -30px))' }}>
          <polygon points="262,60 292,60 336,420 306,420" fill="url(#tg-sheen)" opacity={0.6} />
        </g>
      </g>

      {/* Condensation droplets */}
      {[...DROPLETS_L, ...DROPLETS_R].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#fff" opacity={0.28} />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" opacity={0.8} />
        </g>
      ))}

      {/* Frame edges */}
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <polyline points={pts(top.left, top.front, top.right)} stroke="#6fb7aa" strokeWidth={3} />
        <polyline points={pts(inner.left, inner.front, inner.right)} stroke="#d6f3ee" strokeWidth={1.2} opacity={0.8} />
        <line x1={top.left[0]} y1={top.left[1]} x2={bot.left[0]} y2={bot.left[1]} stroke="#7cc4b7" strokeWidth={2.5} />
        <line x1={top.front[0]} y1={top.front[1]} x2={bot.front[0]} y2={bot.front[1]} stroke="#7cc4b7" strokeWidth={3} />
        <line x1={top.right[0]} y1={top.right[1]} x2={bot.right[0]} y2={bot.right[1]} stroke="#7cc4b7" strokeWidth={2.5} />
        <line x1={top.front[0] - 1.5} y1={top.front[1] + 4} x2={bot.front[0] - 1.5} y2={bot.front[1] - 4} stroke="#fff" strokeWidth={1} opacity={0.65} />
        <polyline points={pts(bot.left, bot.front, bot.right)} stroke="#6fb7aa" strokeWidth={2} opacity={0.8} />
      </g>
    </g>
  );
}
