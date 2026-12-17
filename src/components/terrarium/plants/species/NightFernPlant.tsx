import { useId, useState } from 'react';
import { motion } from 'motion/react';
import type { PlantRendererProps } from '../types';
import { NIGHT_FERN_PALETTES } from '../shared/palettes';
import {
  ContactShadow,
  DewDrops,
  FallenLeaves,
  SeedBulb,
} from '../shared/primitives';
import { clamp, lerp, quadBezierAt, seededJitter } from '../shared/utils';

interface FrondConfig {
  /** Base horizontal spread of frond tip from crown. */
  dx: number;
  /** Base vertical reach of frond tip. */
  dy: number;
  /** Mid-curve lift factor. */
  arcLift: number;
  pinnaePairs: number;
  scale: number;
  isBack?: boolean;
}

function PinnateFrond({
  dx,
  dy,
  arcLift,
  pinnaePairs,
  scale,
  fill,
  stemColor,
  stroke,
  droop,
}: {
  dx: number;
  dy: number;
  arcLift: number;
  pinnaePairs: number;
  scale: number;
  fill: string;
  stemColor: string;
  stroke: string;
  droop: number;
}) {
  const dir = dx >= 0 ? 1 : -1;
  const endX = dx;
  const endY = dy + droop * 0.45;
  const ctrlX = dx * 0.45;
  const ctrlY = dy * arcLift;

  const pinnae = [];
  for (let i = 1; i <= pinnaePairs; i++) {
    const t = i / (pinnaePairs + 1);
    const [px, py] = quadBezierAt([0, 0], [ctrlX, ctrlY], [endX, endY], t);
    const taper = Math.sin(t * Math.PI * 0.9 + 0.2);
    const len = 18 * scale * taper;
    const wid = 4.2 * scale * taper;
    const baseAngle = Math.atan2(endY - ctrlY, endX - ctrlX) * (180 / Math.PI);

    pinnae.push(
      <g
        key={`p-${i}`}
        transform={`translate(${px} ${py}) rotate(${baseAngle + dir * 56})`}
      >
        <path
          d={`M0 0 Q ${len * 0.5} ${-wid} ${len} 0 Q ${len * 0.5} ${wid} 0 0 Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={0.7}
        />
      </g>,
      <g
        key={`q-${i}`}
        transform={`translate(${px} ${py}) rotate(${baseAngle - dir * 56})`}
      >
        <path
          d={`M0 0 Q ${len * 0.5} ${-wid} ${len} 0 Q ${len * 0.5} ${wid} 0 0 Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={0.7}
        />
      </g>
    );
  }

  const [nudge, setNudge] = useState(0);

  return (
    <motion.g
      style={{ transformOrigin: '0px 0px', cursor: 'pointer' }}
      whileHover={{ scale: 1.04, rotate: dir * -4 }}
      whileTap={{ scale: 0.96, rotate: dir * 6 }}
      animate={{ rotate: nudge % 2 === 1 ? [0, dir * -6, dir * 4, 0] : 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 14 }}
      onPointerEnter={() => setNudge((c) => c + 1)}
    >
      <path
        d={`M0 0 Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
        fill="none"
        stroke={stemColor}
        strokeWidth={2.4 * scale}
        strokeLinecap="round"
      />
      {pinnae}
    </motion.g>
  );
}

function FiddleheadSprout({
  stemColor,
  tipColor,
  droop,
}: {
  stemColor: string;
  tipColor: string;
  droop: number;
}) {
  return (
    <g>
      <path
        d={`M0 0 Q -4 -22 ${8 + droop * 0.25} -34 C 18 -40, 22 -26, 13 -22 C 7 -20, 6 -27, 11 -28`}
        fill="none"
        stroke={stemColor}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <circle
        cx={11}
        cy={-28}
        r={3.6}
        fill={tipColor}
        stroke={stemColor}
        strokeWidth={1}
      />
    </g>
  );
}

function NightBloom({ isNight }: { isNight: boolean }) {
  return (
    <motion.g
      style={{ transformOrigin: '0px 0px', cursor: 'pointer' }}
      whileHover={{ scale: 1.15, rotate: 12 }}
      whileTap={{ scale: 0.9, rotate: -12 }}
      transition={{ type: 'spring', stiffness: 320, damping: 14 }}
    >
      <circle
        r={isNight ? 20 : 12}
        fill="#a78bfa"
        opacity={isNight ? 0.36 : 0.16}
      />
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-8.5}
          rx={4.2}
          ry={8.8}
          fill={isNight ? '#ede9fe' : '#ddd6fe'}
          stroke="#7c3aed"
          strokeWidth={0.95}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle
        r={4.2}
        fill="#67e8f9"
        stroke="#0891b2"
        strokeWidth={1}
      />
      <circle cx={-1.2} cy={-1.2} r={1.4} fill="#fff" opacity={0.9} />
    </motion.g>
  );
}

export function NightFernPlant({
  growthStage,
  healthStatus,
  growthProgress,
  seed,
  isNight = false,
  isWet = false,
}: PlantRendererProps) {
  const uid = useId().replace(/:/g, '');
  const pal = NIGHT_FERN_PALETTES[healthStatus] ?? NIGHT_FERN_PALETTES.healthy;

  if (growthStage === 'seed') {
    return (
      <SeedBulb
        growthProgress={growthProgress}
        lightColor="#7f9b8c"
        darkColor="#3c5247"
        sproutTipColor="#2dd4bf"
      />
    );
  }

  const frondGrad = `nf-frond-${uid}`;

  if (growthStage === 'sprout') {
    const t = clamp((growthProgress - 5) / 20, 0, 1);
    return (
      <g>
        <ContactShadow radius={18} />
        <FallenLeaves healthStatus={healthStatus} />
        <g className="plant-body" transform={`scale(${lerp(0.72, 1.0, t)})`}>
          <FiddleheadSprout
            stemColor={pal.stemDark}
            tipColor={pal.leafLight}
            droop={pal.droop}
          />
          <PinnateFrond
            dx={-32}
            dy={-24}
            arcLift={0.85}
            pinnaePairs={4}
            scale={0.62}
            fill={pal.leafDark}
            stemColor={pal.stemDark}
            stroke={pal.stroke}
            droop={pal.droop}
          />
        </g>
      </g>
    );
  }

  const stageScale =
    growthStage === 'growing'
      ? lerp(0.68, 0.92, clamp((growthProgress - 25) / 45, 0, 1))
      : lerp(0.94, 1.08, clamp((growthProgress - 70) / 30, 0, 1));
  const size = stageScale * pal.heightFactor;

  const fronds: FrondConfig[] = [
    // Back depth fronds
    { dx: -44, dy: -82, arcLift: 0.92, pinnaePairs: 6, scale: 0.85, isBack: true },
    { dx: 42, dy: -84, arcLift: 0.92, pinnaePairs: 6, scale: 0.85, isBack: true },
    // Front arching rosette fronds
    { dx: -68, dy: -52, arcLift: 0.95, pinnaePairs: 6, scale: 0.9 },
    { dx: 66, dy: -54, arcLift: 0.95, pinnaePairs: 6, scale: 0.9 },
    { dx: -6 + seededJitter(seed, 3) * 8, dy: -102, arcLift: 0.78, pinnaePairs: 7, scale: 1.0 },
  ];

  const activeFronds = growthStage === 'growing' ? fronds.slice(1) : fronds;
  const showBloom =
    (growthStage === 'flowering' || growthStage === 'mature') &&
    healthStatus !== 'wilting' &&
    healthStatus !== 'dead';

  return (
    <g>
      <defs>
        <linearGradient id={frondGrad} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={pal.leafDark} />
          <stop offset="1" stopColor={pal.leafLight} />
        </linearGradient>
      </defs>

      <ContactShadow radius={30 * size} />
      <FallenLeaves healthStatus={healthStatus} />

      <g className="plant-body" transform={`scale(${size})`}>
        {activeFronds
          .filter((f) => f.isBack)
          .map((f, i) => (
            <PinnateFrond
              key={`back-${i}`}
              dx={f.dx + seededJitter(seed, i + 20) * 6}
              dy={f.dy}
              arcLift={f.arcLift}
              pinnaePairs={f.pinnaePairs}
              scale={f.scale}
              fill={pal.leafBack}
              stemColor={pal.stemDark}
              stroke={pal.stroke}
              droop={pal.droop}
            />
          ))}

        {activeFronds
          .filter((f) => !f.isBack)
          .map((f, i) => (
            <PinnateFrond
              key={`front-${i}`}
              dx={f.dx + seededJitter(seed, i + 30) * 6}
              dy={f.dy}
              arcLift={f.arcLift}
              pinnaePairs={f.pinnaePairs}
              scale={f.scale}
              fill={`url(#${frondGrad})`}
              stemColor={pal.stemLight}
              stroke={pal.stroke}
              droop={pal.droop}
            />
          ))}

        {/* Bioluminescent night blooms on mature/flowering ferns */}
        {showBloom && (
          <g transform="translate(4 -108)">
            <NightBloom isNight={isNight} />
          </g>
        )}

        {isWet && (
          <DewDrops
            points={[
              [-36, -54],
              [34, -52],
            ]}
          />
        )}
      </g>
    </g>
  );
}
