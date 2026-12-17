import type { PlantRendererProps } from './types';
import { resolvePlantRenderer } from './registry';

/**
 * Strategy entry point: delegates rendering to the species-specific
 * component registered in `registry.ts`.
 */
export function PlantRenderer(props: PlantRendererProps) {
  const SpeciesComponent = resolvePlantRenderer(props.speciesId);
  return <SpeciesComponent {...props} />;
}
