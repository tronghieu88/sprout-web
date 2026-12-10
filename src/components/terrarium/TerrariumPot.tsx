import {
  BODY_BOT_A,
  BODY_TOP_A,
  P,
  RIM_A,
  SOIL_A,
  Z_BOTTOM,
  Z_RIM_BOT,
  Z_RIM_TOP,
  Z_SOIL_TOP,
  corners,
  faceTop,
  pts,
  taperedFrontLeft,
  taperedFrontRight,
} from './iso';

/* ------------------------------------------------------------------ */
/* Shared gradients / filters                                          */
/* ------------------------------------------------------------------ */

export function TerrariumDefs() {
  return (
    <defs>
      {/* Matte terracotta ceramic gradients */}
      <linearGradient id="tg-pot-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e29068" />
        <stop offset="1" stopColor="#c56d46" />
      </linearGradient>
      <linearGradient id="tg-rim-fl" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#d47b54" />
        <stop offset="1" stopColor="#ba623d" />
      </linearGradient>
      <linearGradient id="tg-rim-fr" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#b8603b" />
        <stop offset="1" stopColor="#994b2b" />
      </linearGradient>
      <linearGradient id="tg-body-fl" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#bd6540" />
        <stop offset="0.18" stopColor="#c8704a" />
        <stop offset="1" stopColor="#9f4d2c" />
      </linearGradient>
      <linearGradient id="tg-body-fr" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor="#9d4b2b" />
        <stop offset="0.18" stopColor="#ab5734" />
        <stop offset="1" stopColor="#813b1f" />
      </linearGradient>

      {/* Moss & organic accents */}
      <radialGradient id="tg-moss" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0" stopColor="#94cc6d" />
        <stop offset="0.6" stopColor="#70a14c" />
        <stop offset="1" stopColor="#547d38" />
      </radialGradient>
      <radialGradient id="tg-rock" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#dcd8d0" />
        <stop offset="1" stopColor="#8f8b84" />
      </radialGradient>
      <filter id="tg-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Surface organic details                                             */
/* ------------------------------------------------------------------ */

const CLUMPS: ReadonlyArray<readonly [number, number, number]> = [
  [-0.58, -0.48, 16],
  [0.52, -0.58, 13],
  [-0.52, 0.52, 15],
  [0.58, 0.48, 18],
  [0.08, 0.68, 11],
  [-0.76, 0.04, 11],
  [0.78, -0.08, 10],
  [0.0, -0.72, 13],
  [-0.28, -0.24, 9],
  [0.3, 0.28, 9],
];

const TUFTS: ReadonlyArray<readonly [number, number]> = [
  [-0.66, -0.14],
  [0.38, -0.66],
  [0.66, 0.2],
  [-0.32, 0.7],
];

export function CeramicPot() {
  const [sx, sy] = P(0.06, 0.08, Z_BOTTOM);
  const rimOuterTop = corners(RIM_A, Z_RIM_TOP);
  const rimOuterBot = corners(RIM_A, Z_RIM_BOT);
  const bodyTop = corners(BODY_TOP_A, Z_RIM_BOT);
  const bodyBot = corners(BODY_BOT_A, Z_BOTTOM);
  const rimInner = corners(SOIL_A, Z_RIM_TOP);
  const soilInner = corners(SOIL_A, Z_SOIL_TOP);

  return (
    <g>
      {/* Ground shadow */}
      <ellipse
        cx={sx + 10}
        cy={sy + 4}
        rx={148}
        ry={52}
        fill="#1c3a2c"
        opacity={0.26}
        filter="url(#tg-blur)"
      />

      {/* Tapered ceramic pot body */}
      <polygon
        points={taperedFrontLeft(BODY_TOP_A, Z_RIM_BOT, BODY_BOT_A, Z_BOTTOM)}
        fill="url(#tg-body-fl)"
      />
      <polygon
        points={taperedFrontRight(BODY_TOP_A, Z_RIM_BOT, BODY_BOT_A, Z_BOTTOM)}
        fill="url(#tg-body-fr)"
      />
      {/* Cast shadow directly underneath the overhanging rim lip */}
      <polygon
        points={taperedFrontLeft(BODY_TOP_A, Z_RIM_BOT, BODY_TOP_A - 0.02, Z_RIM_BOT - 0.1)}
        fill="#592613"
        opacity={0.28}
      />
      <polygon
        points={taperedFrontRight(BODY_TOP_A, Z_RIM_BOT, BODY_TOP_A - 0.02, Z_RIM_BOT - 0.1)}
        fill="#441c0d"
        opacity={0.32}
      />
      {/* Subtle center corner highlight on the tapered body */}
      <line
        x1={bodyTop.front[0]}
        y1={bodyTop.front[1] + 2}
        x2={bodyBot.front[0]}
        y2={bodyBot.front[1] - 2}
        stroke="#e8a17e"
        strokeWidth={1.2}
        opacity={0.38}
      />

      {/* Overhanging thick terracotta rim band */}
      <polygon
        points={taperedFrontLeft(RIM_A, Z_RIM_TOP, RIM_A, Z_RIM_BOT)}
        fill="url(#tg-rim-fl)"
      />
      <polygon
        points={taperedFrontRight(RIM_A, Z_RIM_TOP, RIM_A, Z_RIM_BOT)}
        fill="url(#tg-rim-fr)"
      />
      {/* Underside lip bevel line */}
      <polyline
        points={pts(rimOuterBot.left, rimOuterBot.front, rimOuterBot.right)}
        fill="none"
        stroke="#7a381d"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Rim center vertical edge highlight */}
      <line
        x1={rimOuterTop.front[0]}
        y1={rimOuterTop.front[1] + 1}
        x2={rimOuterBot.front[0]}
        y2={rimOuterBot.front[1] - 1}
        stroke="#f2b594"
        strokeWidth={1.2}
        opacity={0.5}
      />

      {/* Terracotta top rim face */}
      <polygon
        points={faceTop(RIM_A, Z_RIM_TOP)}
        fill="url(#tg-pot-top)"
        stroke="#a85634"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {/* Rim front specular edge */}
      <polyline
        points={pts(rimOuterTop.left, rimOuterTop.front, rimOuterTop.right)}
        fill="none"
        stroke="#f5ba9a"
        strokeWidth={1.8}
        opacity={0.78}
        strokeLinejoin="round"
      />

      {/* Inner rim walls (recess down to the mossy soil surface) */}
      <polygon
        points={pts(rimInner.back, rimInner.left, soilInner.left, soilInner.back)}
        fill="#8e4526"
      />
      <polygon
        points={pts(rimInner.back, rimInner.right, soilInner.right, soilInner.back)}
        fill="#75371d"
      />

      {/* Mossy soil top surface */}
      <polygon
        points={faceTop(SOIL_A, Z_SOIL_TOP)}
        fill="url(#tg-moss)"
        stroke="#4a7133"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />

      {CLUMPS.map(([x, y, r], i) => {
        const [cx, cy] = P(x, y, Z_SOIL_TOP);
        return (
          <g key={i}>
            <ellipse
              cx={cx}
              cy={cy + 1.5}
              rx={r}
              ry={r * 0.5}
              fill="#4a7133"
              opacity={0.42}
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={r}
              ry={r * 0.5}
              fill={i % 2 ? '#9cd176' : '#85ba5e'}
              opacity={0.86}
            />
            <ellipse
              cx={cx - r * 0.2}
              cy={cy - r * 0.12}
              rx={r * 0.55}
              ry={r * 0.25}
              fill="#b8e392"
              opacity={0.68}
            />
          </g>
        );
      })}

      {/* Central dark soil patch where the plant emerges */}
      <ellipse
        cx={P(0, 0, Z_SOIL_TOP)[0]}
        cy={P(0, 0, Z_SOIL_TOP)[1] + 1}
        rx={34}
        ry={17}
        fill="#5a3d25"
        opacity={0.92}
      />
      <ellipse
        cx={P(0, 0, Z_SOIL_TOP)[0]}
        cy={P(0, 0, Z_SOIL_TOP)[1]}
        rx={28}
        ry={14}
        fill="#775333"
      />

      {/* Grass tufts */}
      {TUFTS.map(([x, y], i) => {
        const [tx, ty] = P(x, y, Z_SOIL_TOP);
        return (
          <g
            key={i}
            stroke="#5a943a"
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          >
            <path d={`M${tx - 3} ${ty} q-1 -8 -4 -12`} />
            <path d={`M${tx} ${ty} q0 -10 1 -15`} />
            <path d={`M${tx + 3} ${ty} q2 -8 5 -11`} />
          </g>
        );
      })}

      {/* Smooth decorative pebbles on top of the moss */}
      {(
        [
          [0.58, -0.34, 13],
          [-0.64, 0.38, 10],
        ] as const
      ).map(([x, y, r], i) => {
        const [rx, ry] = P(x, y, Z_SOIL_TOP);
        return (
          <g key={i}>
            <ellipse
              cx={rx + 3}
              cy={ry + 2}
              rx={r * 1.1}
              ry={r * 0.5}
              fill="#000"
              opacity={0.22}
            />
            <ellipse
              cx={rx}
              cy={ry - r * 0.35}
              rx={r}
              ry={r * 0.75}
              fill="url(#tg-rock)"
              stroke="#6f6c66"
              strokeWidth={0.8}
            />
            <ellipse
              cx={rx - r * 0.3}
              cy={ry - r * 0.65}
              rx={r * 0.35}
              ry={r * 0.2}
              fill="#fff"
              opacity={0.38}
            />
          </g>
        );
      })}
    </g>
  );
}
