import type { ComponentType } from 'react';
import type { PlantState } from 'floragen';

export interface PlantRendererProps {
  speciesId: string;
  growthStage: PlantState['growthStage'];
  healthStatus: PlantState['healthStatus'];
  growthProgress: number;
  seed: number;
  isNight?: boolean;
  isWet?: boolean;
}

export type SpeciesRendererComponent = ComponentType<PlantRendererProps>;
