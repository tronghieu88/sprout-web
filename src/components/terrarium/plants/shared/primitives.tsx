import { useId } from 'react';
import type { PlantState } from 'floragen';

export function ContactShadow({ radius }: { radius: number }) {
  return (
    <ellipse
      cx={8}
      cy={3}
      rx={radius}
      ry={radius * 0.4}
      fill="#1b3a14"
      opacity={0.28}
    />
  );
}

interface SeedBulbProps {
  growthProgress: number;
  lightColor: string;
  darkColor: string;
  sproutTipColor?: string;
}

/**
 * Renders a resting seed; when `growthProgress >= 2`, shows a subtle crack
 * with a tiny emerging green shoot right before entering `sprout`.
 */
export function SeedBulb({
  growthProgress,
  lightColor,
  darkColor,
  sproutTipColor = '#84cc16',
}: SeedBulbProps) {
  const uid = useId().replace(/:/g, '');
  const cracking = growthProgress >= 2;

  return (
    <g>
      <defs>
        <radialGradient id={`seed-${uid}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={lightColor} />
          <stop offset="1" stopColor={darkColor} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={2} rx={20} ry={9} fill="#5a3d24" opacity={0.7} />
      <ellipse cx={0} cy={-1} rx={16} ry={7.5} fill="#8a6540" />
      <ellipse
        cx={0}
        cy={-5}
        rx={9.5}
        ry={6.2}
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
      {cracking && (
        <g>
          <path
            d="M-1 -9 Q1 -15 4 -17"
            fill="none"
            stroke={sproutTipColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <ellipse
            cx={5}
            cy={-18}
            rx={3.5}
            ry={2}
            fill={sproutTipColor}
            transform="rotate(-25 5 -18)"
          />
        </g>
      )}
    </g>
  );
}

/** Fallen dried leaves resting on the moss when a plant has died. */
export function FallenLeaves({ healthStatus }: { healthStatus: PlantState['healthStatus'] }) {
  if (healthStatus !== 'dead') return null;
  return (
    <g opacity={0.85}>
      <ellipse
        cx={-22}
        cy={6}
        rx={9}
        ry={4}
        fill="#7c6851"
        stroke="#4a3d2f"
        strokeWidth={0.8}
        transform="rotate(14 -22 6)"
      />
      <ellipse
        cx={25}
        cy={4}
        rx={8}
        ry={3.5}
        fill="#6e5c47"
        stroke="#4a3d2f"
        strokeWidth={0.8}
        transform="rotate(-18 25 4)"
      />
      <ellipse
        cx={10}
        cy={10}
        rx={7}
        ry={3}
        fill="#87735a"
        stroke="#4a3d2f"
        strokeWidth={0.8}
        transform="rotate(8 10 10)"
      />
    </g>
  );
}

/** Subtle glistening dew droplets on leaves when raining or freshly watered. */
export function DewDrops({
  points,
}: {
  points: ReadonlyArray<readonly [number, number]>;
}) {
  return (
    <g pointerEvents="none">
      {points.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={2.2} fill="#e0f2fe" opacity={0.82} />
          <circle cx={x - 0.6} cy={y - 0.6} r={0.8} fill="#ffffff" opacity={0.95} />
        </g>
      ))}
    </g>
  );
}
