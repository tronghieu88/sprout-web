import type { PotStyle } from '@/store/settingsStore';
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

interface PotPalette {
  topStart: string;
  topEnd: string;
  topStroke: string;
  rimSpec: string;
  rimFlStart: string;
  rimFlEnd: string;
  rimFrStart: string;
  rimFrEnd: string;
  lipUnder: string;
  bodyFlTop: string;
  bodyFlMid: string;
  bodyFlBot: string;
  bodyFrTop: string;
  bodyFrMid: string;
  bodyFrBot: string;
  innerL: string;
  innerR: string;
  cornerHi: string;
}

const POT_PALETTES: Record<PotStyle, PotPalette> = {
  terracotta: {
    topStart: '#e29068',
    topEnd: '#c56d46',
    topStroke: '#a85634',
    rimSpec: '#f5ba9a',
    rimFlStart: '#d47b54',
    rimFlEnd: '#ba623d',
    rimFrStart: '#b8603b',
    rimFrEnd: '#994b2b',
    lipUnder: '#7a381d',
    bodyFlTop: '#bd6540',
    bodyFlMid: '#c8704a',
    bodyFlBot: '#9f4d2c',
    bodyFrTop: '#9d4b2b',
    bodyFrMid: '#ab5734',
    bodyFrBot: '#813b1f',
    innerL: '#8e4526',
    innerR: '#75371d',
    cornerHi: '#e8a17e',
  },
  'ceramic-white': {
    topStart: '#faf7f2',
    topEnd: '#e6dfd5',
    topStroke: '#c9bfb2',
    rimSpec: '#ffffff',
    rimFlStart: '#f2ece4',
    rimFlEnd: '#dfd7cb',
    rimFrStart: '#dcd3c7',
    rimFrEnd: '#c7bdb0',
    lipUnder: '#a69c8f',
    bodyFlTop: '#e3dbd0',
    bodyFlMid: '#ede7de',
    bodyFlBot: '#cfc6b9',
    bodyFrTop: '#cbc2b5',
    bodyFrMid: '#d5cdc0',
    bodyFrBot: '#b5ac9f',
    innerL: '#b9afa2',
    innerR: '#9e9487',
    cornerHi: '#ffffff',
  },
  'slate-stone': {
    topStart: '#858f99',
    topEnd: '#68727d',
    topStroke: '#505963',
    rimSpec: '#b0b9c2',
    rimFlStart: '#757f8a',
    rimFlEnd: '#5e6873',
    rimFrStart: '#5e6873',
    rimFrEnd: '#49525c',
    lipUnder: '#363d45',
    bodyFlTop: '#636d78',
    bodyFlMid: '#6d7782',
    bodyFlBot: '#4d5661',
    bodyFrTop: '#4e5761',
    bodyFrMid: '#58626d',
    bodyFrBot: '#3c444d',
    innerL: '#4a535c',
    innerR: '#3a414a',
    cornerHi: '#9ea8b3',
  },
};

/* ------------------------------------------------------------------ */
/* Shared gradients / filters                                          */
/* ------------------------------------------------------------------ */

export function TerrariumDefs({ potStyle }: { potStyle: PotStyle }) {
  const pal = POT_PALETTES[potStyle] ?? POT_PALETTES.terracotta;
  return (
    <defs>
      <linearGradient id="tg-pot-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={pal.topStart} />
        <stop offset="1" stopColor={pal.topEnd} />
      </linearGradient>
      <linearGradient id="tg-rim-fl" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={pal.rimFlStart} />
        <stop offset="1" stopColor={pal.rimFlEnd} />
      </linearGradient>
      <linearGradient id="tg-rim-fr" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor={pal.rimFrStart} />
        <stop offset="1" stopColor={pal.rimFrEnd} />
      </linearGradient>
      <linearGradient id="tg-body-fl" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={pal.bodyFlTop} />
        <stop offset="0.18" stopColor={pal.bodyFlMid} />
        <stop offset="1" stopColor={pal.bodyFlBot} />
      </linearGradient>
      <linearGradient id="tg-body-fr" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor={pal.bodyFrTop} />
        <stop offset="0.18" stopColor={pal.bodyFrMid} />
        <stop offset="1" stopColor={pal.bodyFrBot} />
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
      <filter id="tg-contact" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.2" />
      </filter>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Surface organic details                                             */
/* ------------------------------------------------------------------ */

const CLUMPS: ReadonlyArray<readonly [number, number, number]> = [
  [-0.42, -0.36, 12],
  [0.38, -0.42, 10],
  [-0.38, 0.38, 11],
  [0.42, 0.35, 13],
  [0.06, 0.5, 8],
  [-0.54, 0.03, 8],
  [0.56, -0.06, 7.5],
  [0.0, -0.52, 9.5],
  [-0.2, -0.18, 7],
  [0.22, 0.2, 7],
];

const TUFTS: ReadonlyArray<readonly [number, number]> = [
  [-0.48, -0.1],
  [0.28, -0.48],
  [0.48, 0.14],
  [-0.24, 0.5],
];

interface CeramicPotProps {
  potStyle: PotStyle;
  shadowOffsetX?: number;
  soilMoisture?: number;
}

export function CeramicPot({
  potStyle,
  shadowOffsetX = 10,
  soilMoisture = 75,
}: CeramicPotProps) {
  const soilOuterColor =
    soilMoisture < 25 ? '#9c7852' : soilMoisture >= 65 ? '#3d2715' : '#5a3d25';
  const soilInnerColor =
    soilMoisture < 25 ? '#b38d64' : soilMoisture >= 65 ? '#4e321b' : '#775333';
  const pal = POT_PALETTES[potStyle] ?? POT_PALETTES.terracotta;
  const [sx, sy] = P(0.04, 0.06, Z_BOTTOM);
  const rimOuterTop = corners(RIM_A, Z_RIM_TOP);
  const rimOuterBot = corners(RIM_A, Z_RIM_BOT);
  const bodyTop = corners(BODY_TOP_A, Z_RIM_BOT);
  const bodyBot = corners(BODY_BOT_A, Z_BOTTOM);
  const rimInner = corners(SOIL_A, Z_RIM_TOP);
  const soilInner = corners(SOIL_A, Z_SOIL_TOP);

  return (
    <g>
      {/* 2-layer ground shadow: soft ambient cast + crisp contact shadow anchoring pot to ledge */}
      <ellipse
        cx={sx + shadowOffsetX}
        cy={sy + 2}
        rx={108}
        ry={38}
        fill="#152b20"
        opacity={0.22}
        filter="url(#tg-blur)"
        style={{ transition: 'cx 400ms ease-out' }}
      />
      <polygon
        points={faceTop(BODY_BOT_A + 0.04, Z_BOTTOM)}
        fill="#152019"
        opacity={0.42}
        filter="url(#tg-contact)"
        transform={`translate(${(shadowOffsetX * 0.25).toFixed(1)} 3)`}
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
        fill="#1e1410"
        opacity={0.22}
      />
      <polygon
        points={taperedFrontRight(BODY_TOP_A, Z_RIM_BOT, BODY_TOP_A - 0.02, Z_RIM_BOT - 0.1)}
        fill="#140c09"
        opacity={0.26}
      />
      {/* Subtle center corner highlight on the tapered body */}
      <line
        x1={bodyTop.front[0]}
        y1={bodyTop.front[1] + 2}
        x2={bodyBot.front[0]}
        y2={bodyBot.front[1] - 2}
        stroke={pal.cornerHi}
        strokeWidth={1.2}
        opacity={0.38}
      />

      {/* Overhanging thick ceramic rim band */}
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
        stroke={pal.lipUnder}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Rim center vertical edge highlight */}
      <line
        x1={rimOuterTop.front[0]}
        y1={rimOuterTop.front[1] + 1}
        x2={rimOuterBot.front[0]}
        y2={rimOuterBot.front[1] - 1}
        stroke={pal.rimSpec}
        strokeWidth={1.2}
        opacity={0.5}
      />

      {/* Ceramic top rim face */}
      <polygon
        points={faceTop(RIM_A, Z_RIM_TOP)}
        fill="url(#tg-pot-top)"
        stroke={pal.topStroke}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {/* Rim front specular edge */}
      <polyline
        points={pts(rimOuterTop.left, rimOuterTop.front, rimOuterTop.right)}
        fill="none"
        stroke={pal.rimSpec}
        strokeWidth={1.8}
        opacity={0.78}
        strokeLinejoin="round"
      />

      {/* Inner rim walls */}
      <polygon
        points={pts(rimInner.back, rimInner.left, soilInner.left, soilInner.back)}
        fill={pal.innerL}
      />
      <polygon
        points={pts(rimInner.back, rimInner.right, soilInner.right, soilInner.back)}
        fill={pal.innerR}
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

      {/* Central soil patch (reflects Sprout soilMoisture: dry sandy -> rich moist) */}
      <ellipse
        cx={P(0, 0, Z_SOIL_TOP)[0]}
        cy={P(0, 0, Z_SOIL_TOP)[1] + 1}
        rx={26}
        ry={13}
        fill={soilOuterColor}
        opacity={0.92}
        style={{ transition: 'fill 400ms ease' }}
      />
      <ellipse
        cx={P(0, 0, Z_SOIL_TOP)[0]}
        cy={P(0, 0, Z_SOIL_TOP)[1]}
        rx={21}
        ry={10.5}
        fill={soilInnerColor}
        style={{ transition: 'fill 400ms ease' }}
      />

      {/* Grass tufts */}
      {TUFTS.map(([x, y], i) => {
        const [tx, ty] = P(x, y, Z_SOIL_TOP);
        return (
          <g
            key={i}
            stroke="#5a943a"
            strokeWidth={1.3}
            strokeLinecap="round"
            fill="none"
          >
            <path d={`M${tx - 2.5} ${ty} q-1 -6 -3 -9`} />
            <path d={`M${tx} ${ty} q0 -8 1 -11`} />
            <path d={`M${tx + 2.5} ${ty} q1.5 -6 4 -8.5`} />
          </g>
        );
      })}

      {/* Smooth decorative pebbles on top of the moss */}
      {(
        [
          [0.42, -0.24, 9.5],
          [-0.46, 0.28, 7.5],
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
