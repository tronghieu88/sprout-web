import { useId, type ReactElement } from 'react';
import type { PlantRendererProps } from '../types';
import { SUN_MOSS_PALETTES } from '../shared/palettes';
import {
  ContactShadow,
  DewDrops,
  FallenLeaves,
  SeedBulb,
} from '../shared/primitives';
import { clamp, lerp, quadBezierAt, seededJitter } from '../shared/utils';

const LEAF_PATH = 'M0 0 C 8 -16, 38 -18, 56 -2 C 42 13, 12 13, 0 0 Z';

function SunLeaf({
  fill,
  stroke,
  veins = true,
}: {
  fill: string;
  stroke: string;
  veins?: boolean;
}) {
  return (
    <g>
      <path
        d={LEAF_PATH}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      <path
        d="M3 0 Q 28 -3 51 -2"
        fill="none"
        stroke={stroke}
        strokeWidth={0.95}
        opacity={0.5}
      />
      {veins && (
        <>
          <path
            d="M17 -1 L28 -8 M28 -2 L39 -9 M17 0 L28 6 M28 -1 L39 5"
            fill="none"
            stroke={stroke}
            strokeWidth={0.7}
            opacity={0.32}
          />
          <path
            d="M6 -4 C 17 -10, 32 -11, 45 -6"
            fill="none"
            stroke="#fff"
            strokeWidth={1.3}
            opacity={0.35}
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

function SunBlossom({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-9.5}
          rx={5.2}
          ry={9.5}
          fill="#fbcfe8"
          stroke="#ec4899"
          strokeWidth={1}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle r={4.8} fill="#fde047" stroke="#ca8a04" strokeWidth={1} />
      <circle cx={-1.4} cy={-1.4} r={1.5} fill="#fff" opacity={0.75} />
    </g>
  );
}

function stemHeight(
  stage: PlantRendererProps['growthStage'],
  progress: number
): number {
  switch (stage) {
    case 'sprout':
      return lerp(26, 52, clamp((progress - 5) / 20, 0, 1));
    case 'growing':
      return lerp(58, 108, clamp((progress - 25) / 45, 0, 1));
    case 'flowering':
      return lerp(110, 130, clamp((progress - 70) / 15, 0, 1));
    case 'mature':
      return lerp(130, 146, clamp((progress - 85) / 15, 0, 1));
    default:
      return 0;
  }
}

export function SunMossPlant({
  growthStage,
  healthStatus,
  growthProgress,
  seed,
  isWet = false,
}: PlantRendererProps) {
  const uid = useId().replace(/:/g, '');
  const pal = SUN_MOSS_PALETTES[healthStatus] ?? SUN_MOSS_PALETTES.healthy;

  if (growthStage === 'seed') {
    return (
      <SeedBulb
        growthProgress={growthProgress}
        lightColor="#b98a58"
        darkColor="#6b4727"
      />
    );
  }

  const leafGrad = `sm-leaf-${uid}`;
  const stemGrad = `sm-stem-${uid}`;

  const h = stemHeight(growthStage, growthProgress) * pal.heightFactor;
  const swayBias = seededJitter(seed, 1) * 8;
  const lean = pal.lean + swayBias;
  const p0: [number, number] = [0, 0];
  const p1: [number, number] = [lean * 0.35 - swayBias * 0.4, -h * 0.52];
  const p2: [number, number] = [lean, -h];

  const showBranches = growthStage !== 'sprout';
  const branchProgress = clamp((growthProgress - 25) / 45, 0.25, 1);
  const leftBranchBase = quadBezierAt(p0, p1, p2, 0.28);
  const leftBranchTip: [number, number] = [
    leftBranchBase[0] - 26 * branchProgress + pal.lean * 0.3,
    leftBranchBase[1] - 32 * branchProgress + pal.droop * 0.22,
  ];
  const rightBranchBase = quadBezierAt(p0, p1, p2, 0.36);
  const rightBranchTip: [number, number] = [
    rightBranchBase[0] + 25 * branchProgress + pal.lean * 0.3,
    rightBranchBase[1] - 28 * branchProgress + pal.droop * 0.22,
  ];

  const nodes =
    growthStage === 'sprout'
      ? 1
      : growthStage === 'growing'
        ? 3
        : 4;
  const sizeBase = 0.42 + 0.65 * clamp(h / 145, 0, 1);
  const stemWidth =
    growthStage === 'sprout' ? 3.2 : growthStage === 'growing' ? 5 : 6.5;

  const mainLeaves: ReactElement[] = [];
  for (let i = 0; i < nodes; i++) {
    const frac = nodes === 1 ? 0 : i / (nodes - 1);
    const t = nodes === 1 ? 0.94 : 0.28 + 0.66 * frac;
    const [px, py] = quadBezierAt(p0, p1, p2, t);
    const j = seededJitter(seed, i + 10) * 6;
    const scale = sizeBase * (1.04 - 0.38 * frac);
    const angle = -(16 + 42 * frac) + pal.droop + j;

    mainLeaves.push(
      <g
        key={`r${i}`}
        transform={`translate(${px} ${py}) rotate(${angle}) scale(${scale})`}
      >
        <SunLeaf fill={`url(#${leafGrad})`} stroke={pal.stroke} />
      </g>,
      <g
        key={`l${i}`}
        transform={`translate(${px} ${py}) scale(-1 1) rotate(${angle + 5}) scale(${scale * 0.92})`}
      >
        <SunLeaf fill={`url(#${leafGrad})`} stroke={pal.stroke} />
      </g>
    );
  }

  const showBloom =
    (growthStage === 'flowering' || growthStage === 'mature') &&
    healthStatus !== 'wilting' &&
    healthStatus !== 'dead';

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

      <ContactShadow radius={16 + h * 0.2} />
      <FallenLeaves healthStatus={healthStatus} />

      <g className="plant-body">
        {/* Back depth layer: lateral branches */}
        {showBranches && (
          <g>
            <path
              d={`M${leftBranchBase[0]} ${leftBranchBase[1]} Q ${leftBranchBase[0] - 14} ${leftBranchBase[1] - 20} ${leftBranchTip[0]} ${leftBranchTip[1]}`}
              fill="none"
              stroke={pal.stemDark}
              strokeWidth={stemWidth * 0.62}
              strokeLinecap="round"
            />
            <path
              d={`M${rightBranchBase[0]} ${rightBranchBase[1]} Q ${rightBranchBase[0] + 14} ${rightBranchBase[1] - 18} ${rightBranchTip[0]} ${rightBranchTip[1]}`}
              fill="none"
              stroke={pal.stemDark}
              strokeWidth={stemWidth * 0.58}
              strokeLinecap="round"
            />

            {/* Back-layer foliage for 2.5D depth */}
            <g
              transform={`translate(${leftBranchTip[0]} ${leftBranchTip[1]}) rotate(${180 + 28 - pal.droop}) scale(${sizeBase * 0.65})`}
            >
              <SunLeaf fill={pal.leafBack} stroke={pal.stroke} veins={false} />
            </g>
            <g
              transform={`translate(${rightBranchTip[0]} ${rightBranchTip[1]}) rotate(${-26 + pal.droop}) scale(${sizeBase * 0.62})`}
            >
              <SunLeaf fill={pal.leafBack} stroke={pal.stroke} veins={false} />
            </g>
          </g>
        )}

        {/* Main stem */}
        <path
          d={`M0 0 Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`}
          fill="none"
          stroke={pal.stemDark}
          strokeWidth={stemWidth + 1.6}
          strokeLinecap="round"
        />
        <path
          d={`M0 0 Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`}
          fill="none"
          stroke={`url(#${stemGrad})`}
          strokeWidth={stemWidth}
          strokeLinecap="round"
        />
        <path
          d={`M-${stemWidth * 0.2} -2 Q ${p1[0] - stemWidth * 0.2} ${p1[1]} ${p2[0] - stemWidth * 0.2} ${p2[1] + 3}`}
          fill="none"
          stroke="#fff"
          strokeWidth={1.1}
          opacity={0.3}
          strokeLinecap="round"
        />

        {/* Front foliage */}
        {mainLeaves}

        {/* Young apical bud */}
        {!showBloom && healthStatus !== 'dead' && (
          <g
            transform={`translate(${p2[0]} ${p2[1]}) rotate(${-78 + pal.droop * 0.6}) scale(${0.28 + sizeBase * 0.2})`}
          >
            <SunLeaf fill={`url(#${leafGrad})`} stroke={pal.stroke} />
          </g>
        )}

        {/* Blossoms on main stem + side branch in mature */}
        {showBloom && (
          <>
            <g transform={`translate(${p2[0]} ${p2[1] - 6}) rotate(${lean * 0.35})`}>
              <SunBlossom scale={growthStage === 'mature' ? 1.05 : 0.78} />
            </g>
            {growthStage === 'mature' && (
              <g transform={`translate(${leftBranchTip[0]} ${leftBranchTip[1] - 3})`}>
                <SunBlossom scale={0.62} />
              </g>
            )}
          </>
        )}

        {isWet && growthStage !== 'sprout' && (
          <DewDrops
            points={[
              [p2[0] - 18, p2[1] + 28],
              [p2[0] + 22, p2[1] + 44],
            ]}
          />
        )}
      </g>
    </g>
  );
}
