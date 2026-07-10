import type { ArchetypeId } from './types';

/** Palette + layout biases per city archetype. */
export interface Archetype {
  id: ArchetypeId;
  label: string;
  /** Wall colors for ordinary houses. */
  walls: string[];
  /** Roof colors. */
  roofs: string[];
  water: string;
  cobble: string;
  street: string;
  park: string;
  /** Probability of a canal/river crossing the plate. */
  waterChance: number;
  /** Water body style. */
  waterStyle: 'canal' | 'river' | 'harbor' | 'none';
  /** Chance any given house gets an Amsterdam-style fancy gable. */
  fancyGableChance: number;
  /** Trees are firs (alpine) vs round. */
  firTrees: boolean;
  /** Chance of a tram appearing on a street. */
  tramChance: number;
  /** Typical building floors [min, max]. */
  floorRange: [number, number];
  tramColor: string;
}

const EURO_WALLS = ['#efe7d8', '#e9ddc8', '#e5d5c0', '#dfe3de', '#e8d2b8', '#d9c9b2', '#c9b8a0'];
const EURO_ROOFS = ['#b06f5c', '#a26352', '#96594b', '#8e6e5a', '#7d8a94'];

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  canal: {
    id: 'canal',
    label: 'Canal town',
    walls: ['#f0e7d5', '#e8dbc2', '#dccaa9', '#d3b891', '#e9dfd0', '#c9a97f', '#b98f6f'],
    roofs: ['#a5624f', '#96604e', '#8a5a4a', '#7d7468', '#b06f5c'],
    water: '#74aebc',
    cobble: '#bcc0c5',
    street: '#a4a8ae',
    park: '#9db77f',
    waterChance: 1,
    waterStyle: 'canal',
    fancyGableChance: 0.65,
    firTrees: false,
    tramChance: 0.85,
    floorRange: [2, 3],
    tramColor: '#4a7fb5',
  },
  riverside: {
    id: 'riverside',
    label: 'Riverside old town',
    walls: EURO_WALLS,
    roofs: EURO_ROOFS,
    water: '#84b3bd',
    cobble: '#bcc0c5',
    street: '#acb0b6',
    park: '#9db77f',
    waterChance: 0.9,
    waterStyle: 'river',
    fancyGableChance: 0.15,
    firTrees: false,
    tramChance: 0.75,
    floorRange: [2, 3],
    tramColor: '#c9524a',
  },
  coastal: {
    id: 'coastal',
    label: 'Harbor town',
    walls: ['#f2ece0', '#e8e2d4', '#dce4e4', '#e6d8c4', '#d3dde0', '#e9d9c2'],
    roofs: ['#c96f5a', '#b56450', '#8ba0a8', '#a2705c'],
    water: '#79aebe',
    cobble: '#c0c2c4',
    street: '#b0b2b4',
    park: '#a3ba85',
    waterChance: 1,
    waterStyle: 'harbor',
    fancyGableChance: 0.1,
    firTrees: false,
    tramChance: 0.3,
    floorRange: [1, 3],
    tramColor: '#d9a441',
  },
  alpine: {
    id: 'alpine',
    label: 'Alpine village',
    walls: ['#efe7d8', '#e6d9c2', '#d9c0a0', '#c8a37e', '#b08b68', '#e2d8c8'],
    roofs: ['#6e5a4c', '#5f4f44', '#7a5f4e', '#8a7360'],
    water: '#8cc0c4',
    cobble: '#bfc2c0',
    street: '#afb2b0',
    park: '#94b07a',
    waterChance: 0.35,
    waterStyle: 'river',
    fancyGableChance: 0,
    firTrees: true,
    tramChance: 0.15,
    floorRange: [1, 2],
    tramColor: '#b5443c',
  },
  grid: {
    id: 'grid',
    label: 'Downtown grid',
    walls: ['#ece8e0', '#e0dcd4', '#d8d2c6', '#cfc9bd', '#e4dac8', '#ccd0d4'],
    roofs: ['#9a968e', '#8a8780', '#a89884', '#7d7b76'],
    water: '#84b3bd',
    cobble: '#bfc1c4',
    street: '#aaacaf',
    park: '#9db77f',
    waterChance: 0.25,
    waterStyle: 'river',
    fancyGableChance: 0,
    firTrees: false,
    tramChance: 0.6,
    floorRange: [3, 6],
    tramColor: '#3f8a5f',
  },
};
