import type { PlantState } from 'floragen';

export interface PlantHealthPalette {
  leafLight: string;
  leafDark: string;
  leafBack: string;
  stroke: string;
  stemLight: string;
  stemDark: string;
  droop: number;
  lean: number;
  heightFactor: number;
}

export const SUN_MOSS_PALETTES: Record<PlantState['healthStatus'], PlantHealthPalette> = {
  healthy: {
    leafLight: '#a7f070',
    leafDark: '#2f9e44',
    leafBack: '#217834',
    stroke: '#1b692c',
    stemLight: '#5cb85c',
    stemDark: '#2f7d32',
    droop: 0,
    lean: 0,
    heightFactor: 1,
  },
  normal: {
    leafLight: '#9fdc6a',
    leafDark: '#4d9a3a',
    leafBack: '#39782b',
    stroke: '#2e6323',
    stemLight: '#6ab04c',
    stemDark: '#3c7a2e',
    droop: 5,
    lean: 3,
    heightFactor: 1,
  },
  stressed: {
    leafLight: '#d4d96a',
    leafDark: '#8f9a33',
    leafBack: '#6d7525',
    stroke: '#5a611e',
    stemLight: '#a3a83e',
    stemDark: '#6f7a2b',
    droop: 20,
    lean: 9,
    heightFactor: 0.96,
  },
  wilting: {
    leafLight: '#cdb35a',
    leafDark: '#8a6f2a',
    leafBack: '#6b551f',
    stroke: '#59471a',
    stemLight: '#a08a3c',
    stemDark: '#6b5a24',
    droop: 48,
    lean: 24,
    heightFactor: 0.82,
  },
  dead: {
    leafLight: '#a39683',
    leafDark: '#5f5445',
    leafBack: '#473f34',
    stroke: '#3d352b',
    stemLight: '#7b6e5c',
    stemDark: '#4a4034',
    droop: 78,
    lean: 38,
    heightFactor: 0.64,
  },
};

export const NIGHT_FERN_PALETTES: Record<PlantState['healthStatus'], PlantHealthPalette> = {
  healthy: {
    leafLight: '#5eead4',
    leafDark: '#0f766e',
    leafBack: '#0b5751',
    stroke: '#115e59',
    stemLight: '#2dd4bf',
    stemDark: '#134e4a',
    droop: 0,
    lean: 0,
    heightFactor: 1,
  },
  normal: {
    leafLight: '#67d4c0',
    leafDark: '#1f7a70',
    leafBack: '#165b53',
    stroke: '#144d47',
    stemLight: '#38b5a3',
    stemDark: '#19544e',
    droop: 5,
    lean: 3,
    heightFactor: 1,
  },
  stressed: {
    leafLight: '#9cc79a',
    leafDark: '#5a7e5c',
    leafBack: '#456147',
    stroke: '#3b543d',
    stemLight: '#7ba37c',
    stemDark: '#4b6b4d',
    droop: 18,
    lean: 8,
    heightFactor: 0.95,
  },
  wilting: {
    leafLight: '#a89f78',
    leafDark: '#6e6645',
    leafBack: '#544e34',
    stroke: '#47422c',
    stemLight: '#877f5b',
    stemDark: '#595238',
    droop: 44,
    lean: 22,
    heightFactor: 0.82,
  },
  dead: {
    leafLight: '#8f887d',
    leafDark: '#544f47',
    leafBack: '#403c36',
    stroke: '#36322d',
    stemLight: '#6e685f',
    stemDark: '#45413b',
    droop: 74,
    lean: 34,
    heightFactor: 0.64,
  },
};
