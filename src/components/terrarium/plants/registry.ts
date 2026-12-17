import type { SpeciesRendererComponent } from './types';
import { NightFernPlant } from './species/NightFernPlant';
import { SunMossPlant } from './species/SunMossPlant';

const SPECIES_RENDERERS: Record<string, SpeciesRendererComponent> = {
  'sun-moss': SunMossPlant,
  'night-fern': NightFernPlant,
};

/**
 * Resolves the SVG renderer for a species ID.
 * Supports mutated offspring IDs (e.g. `night-fern-gen-1`) by prefix matching,
 * and falls back cleanly to `SunMossPlant` for unknown species.
 */
export function resolvePlantRenderer(speciesId: string): SpeciesRendererComponent {
  if (SPECIES_RENDERERS[speciesId]) {
    return SPECIES_RENDERERS[speciesId];
  }

  const prefixMatch = Object.keys(SPECIES_RENDERERS).find((key) =>
    speciesId.startsWith(`${key}-`)
  );
  if (prefixMatch) {
    return SPECIES_RENDERERS[prefixMatch];
  }

  return SunMossPlant;
}
