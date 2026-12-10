import { useId, type ReactElement } from 'react';
import type { PlantState } from 'floragen';

interface PlantSvgProps {
  speciesId: string;
  growthStage: PlantState['growthStage'];
  healthStatus: PlantState['healthStatus'];
  growthProgress: number;
}

interface Palette {
  leafLight: string;
  leafDark: string;
  stroke: string;
  stemLight: string;
  stemDark: string;
  droop: number;
  lean: number;
  heightFactor: number;
}

const SUN_MOSS_PALETTE: Record<string, Palette> = {
  healthy: { leafLight: '#a7f070', leafDark: '#2f9e44', stroke: '#1f7a34', stemLight: '#5cb85c', stemDark: '#2f7d32', droop: 0, lean: 0, heightFactor: 1 },
  normal: { leafLight: '#9fdc6a', leafDark: '#4d9a3a', stroke: '#35742a', stemLight: '#6ab04c', stemDark: '#3c7a2e', droop: 5, lean: 3, heightFactor: 1 },
  stressed: { leafLight: '#d4d96a', leafDark: '#8f9a33', stroke: '#6b7424', stemLight: '#a3a83e', stemDark: '#6f7a2b', droop: 20, lean: 9, heightFactor: 0.96 },
  wilting: { leafLight: '#cdb35a', leafDark: '#8a6f2a', stroke: '#6a5420', stemLight: '#a08a3c', stemDark: '#6b5a24', droop: 50, lean: 24, heightFactor: 0.82 },
  dead: { leafLight: '#a39683', leafDark: '#5f5445', stroke: '#453c31', stemLight: '#7b6e5c', stemDark: '#4a4034', droop: 82, lean: 38, heightFactor: 0.64 },
};

const NIGHT_FERN_PALETTE: Record<string, Palette> = {
  healthy: { leafLight: '#5eead4', leafDark: '#0f766e', stroke: '#115e59', stemLight: '#2dd4bf', stemDark: '#134e4a', droop: 0, lean: 0, heightFactor: 1 },
  normal: { leafLight: '#67d4c0', leafDark: '#1f7a70', stroke: '#165b53', stemLight: '#38b5a3', stemDark: '#19544e', droop: 5, lean: 3, heightFactor: 1 },
  stressed: { leafLight: '#9cc79a', leafDark: '#5a7e5c', stroke: '#3f5c41', stemLight: '#7ba37c', stemDark: '#4b6b4d', droop: 18, lean: 8, heightFactor: 0.95 },
  wilting: { leafLight: '#a89f78', leafDark: '#6e6645', stroke: '#524b31', stemLight: '#877f5b', stemDark: '#595238', droop: 46, lean: 22, heightFactor: 0.82 },
  dead: { leafLight: '#8f887d', leafDark: '#544f47', stroke: '#3d3933', stemLight: '#6e685f', stemDark: '#45413b', droop: 78, lean: 34, heightFactor: 0.64 },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function stemHeight(stage: PlantState['growthStage'], progress: number): number {
  switch (stage) {
    case 'sprout':
      return lerp(24, 50, clamp((progress - 5) / 20, 0, 1));
    case 'growing':
      return lerp(58, 110, clamp((progress - 25) / 45, 0, 1));
    case 'flowering':
      return lerp(112, 134, clamp((progress - 70) / 15, 0, 1));
    case 'mature':
      return lerp(134, 150, clamp((progress - 85) / 15, 0, 1));
    default:
      return 0;
  }
}

const LEAF_PATH = 'M0 0 C 8 -17, 40 -19, 60 -2 C 44 13, 12 13, 0 0 Z';
const FROND_PATH = 'M0 0 C 12 -11, 36 -12, 58 -3 C 42 5, 18 7, 0 0 Z';

function Leaf({
  fill,
  stroke,
  isFern,
}: {
  fill: string;
  stroke: string;
  isFern: boolean;
}) {
  return (
    <g>
      <path
        d={isFern ? FROND_PATH : LEAF_PATH}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      <path d="M3 0 Q 30 -3 54 -2" fill="none" stroke={stroke} strokeWidth={1} opacity={0.5} />
      {!isFern && (
        <>
          <path
            d="M18 -1 L30 -9 M30 -2 L42 -10 M18 0 L30 7 M30 -1 L42 6"
            fill="none"
            stroke={stroke}
            strokeWidth={0.7}
            opacity={0.35}
          />
          <path
            d="M6 -4 C 18 -11, 34 -12, 48 -6"
            fill="none"
            stroke="#fff"
            strokeWidth={1.4}
            opacity={0.35}
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

function SunFlower() {
  return (
    <g>
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-10}
          rx={5.5}
          ry={10}
          fill="#fbcfe8"
          stroke="#ec4899"
          strokeWidth={1}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle r={5} fill="#fde047" stroke="#ca8a04" strokeWidth={1} />
      <circle cx={-1.5} cy={-1.5} r={1.6} fill="#fff" opacity={0.7} />
    </g>
  );
}

function NightBloom() {
  return (
    <g>
      <circle r={16} fill="#a78bfa" opacity={0.22} />
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-9}
          rx={4.5}
          ry={9.5}
          fill="#ddd6fe"
          stroke="#7c3aed"
          strokeWidth={1}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle r={4.5} fill="#67e8f9" stroke="#0891b2" strokeWidth={1} />
      <circle cx={-1.2} cy={-1.2} r={1.5} fill="#fff" opacity={0.85} />
    </g>
  );
}

export function PlantSvg({
  speciesId,
  growthStage,
  healthStatus,
  growthProgress,
}: PlantSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isFern = speciesId === 'night-fern';
  const paletteSet = isFern ? NIGHT_FERN_PALETTE : SUN_MOSS_PALETTE;
  const pal = paletteSet[healthStatus] ?? paletteSet.healthy;
  const leafGrad = `leaf-${uid}`;
  const stemGrad = `stem-${uid}`;

  /* ---------------- Seed ---------------- */
  if (growthStage === 'seed') {
    return (
      <g>
        <defs>
          <radialGradient id={`seed-${uid}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={isFern ? '#7f9b8c' : '#b98a58'} />
            <stop offset="1" stopColor={isFern ? '#3c5247' : '#6b4727'} />
          </radialGradient>
        </defs>
        <ellipse cx={0} cy={2} rx={20} ry={9} fill="#5a3d24" opacity={0.7} />
        <ellipse cx={0} cy={-1} rx={16} ry={7.5} fill="#8a6540" />
        <ellipse
          cx={0}
          cy={-5}
          rx={9}
          ry={6}
          fill={`url(#seed-${uid})`}
          stroke="#4a3320"
          strokeWidth={1.2}
        />
        <path
          d="M-4 -6 Q0 -9 4 -6"
          fill="none"
          stroke="#e1bd8c"
          strokeWidth={1.2}
          strokeLinecap="round"
          opacity={0.8}
        />
      </g>
    );
  }

  /* ------------- Sprout / growing / flowering / mature ------------- */
  const h = stemHeight(growthStage, growthProgress) * pal.heightFactor;
  const lean = pal.lean + (isFern ? 6 : 0);
  const c1: [number, number] = [lean * 0.3, -h * 0.55];
  const tip: [number, number] = [lean, -h];

  const bez = (t: number): [number, number] => {
    const mt = 1 - t;
    return [
      mt * mt * 0 + 2 * mt * t * c1[0] + t * t * tip[0],
      mt * mt * 0 + 2 * mt * t * c1[1] + t * t * tip[1],
    ];
  };

  const nodes =
    growthStage === 'sprout'
      ? isFern
        ? 2
        : 1
      : growthStage === 'growing'
        ? isFern
          ? 4
          : 3
        : isFern
          ? 6
          : 5;
  const sizeBase = 0.42 + 0.7 * clamp(h / 150, 0, 1);
  const stemWidth =
    growthStage === 'sprout'
      ? 3.0
      : growthStage === 'growing'
        ? isFern
          ? 4.2
          : 5
        : isFern
          ? 5.5
          : 7;

  const leaves: ReactElement[] = [];
  for (let i = 0; i < nodes; i++) {
    const frac = nodes === 1 ? 0 : i / (nodes - 1);
    const t = nodes === 1 ? 0.96 : 0.24 + 0.72 * frac;
    const [px, py] = bez(t);
    const scale = sizeBase * (isFern ? 1.15 - 0.5 * frac : 1.05 - 0.42 * frac);
    const angle = -(isFern ? 8 + 38 * frac : 14 + 46 * frac) + pal.droop;
    leaves.push(
      <g
        key={`r${i}`}
        transform={`translate(${px} ${py}) rotate(${angle}) scale(${scale})`}
      >
        <Leaf fill={`url(#${leafGrad})`} stroke={pal.stroke} isFern={isFern} />
      </g>,
      <g
        key={`l${i}`}
        transform={`translate(${px} ${py}) scale(-1 1) rotate(${angle + 4}) scale(${scale * 0.92})`}
      >
        <Leaf fill={`url(#${leafGrad})`} stroke={pal.stroke} isFern={isFern} />
      </g>
    );
  }

  const showBloom =
    (growthStage === 'flowering' || growthStage === 'mature') &&
    (healthStatus === 'healthy' ||
      healthStatus === 'normal' ||
      healthStatus === 'stressed');

  return (
    <g>
      <defs>
        <linearGradient id={leafGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.leafDark} />
          <stop offset="1" stopColor={pal.leafLight} />
        </linearGradient>
        <linearGradient id={stemGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.stemDark} />
          <stop offset="1" stopColor={pal.stemLight} />
        </linearGradient>
      </defs>

      {/* Contact shadow on the moss */}
      <ellipse
        cx={8}
        cy={3}
        rx={14 + h * 0.18}
        ry={6 + h * 0.07}
        fill="#1b3a14"
        opacity={0.28}
      />

      <g className="plant-body">
        {/* Stem */}
        <path
          d={`M0 0 Q ${c1[0]} ${c1[1]} ${tip[0]} ${tip[1]}`}
          fill="none"
          stroke={pal.stemDark}
          strokeWidth={stemWidth + 1.6}
          strokeLinecap="round"
        />
        <path
          d={`M0 0 Q ${c1[0]} ${c1[1]} ${tip[0]} ${tip[1]}`}
          fill="none"
          stroke={`url(#${stemGrad})`}
          strokeWidth={stemWidth}
          strokeLinecap="round"
        />
        <path
          d={`M-${stemWidth * 0.2} -2 Q ${c1[0] - stemWidth * 0.2} ${c1[1]} ${tip[0] - stemWidth * 0.2} ${tip[1] + 3}`}
          fill="none"
          stroke="#fff"
          strokeWidth={1.2}
          opacity={0.3}
          strokeLinecap="round"
        />

        {leaves}

        {/* New bud at the tip of young plants */}
        {!showBloom && healthStatus !== 'dead' && (
          <g
            transform={`translate(${tip[0]} ${tip[1]}) rotate(${-78 + pal.droop * 0.6}) scale(${0.28 + sizeBase * 0.2})`}
          >
            <Leaf fill={`url(#${leafGrad})`} stroke={pal.stroke} isFern={isFern} />
          </g>
        )}

        {showBloom && (
          <g transform={`translate(${tip[0]} ${tip[1] - 6}) rotate(${lean * 0.4})`}>
            {isFern ? <NightBloom /> : <SunFlower />}
          </g>
        )}
      </g>
    </g>
  );
}
