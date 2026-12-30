export type RealmId = 'ace' | 'hearts' | 'spades' | 'diamonds' | 'clubs';

export interface RealmDefinition {
  id: RealmId;
  name: string;
  place: string;
  line: string;
  scrollAnchor: number;
  range: [number, number];
  textWindow: [number, number, number, number];
  cameraZ: number;
  centerZ: number;
  palette: {
    bg: string;
    fog: string;
    fogDensity: number;
    ambient: string;
    ambientIntensity: number;
    key: string;
    keyIntensity: number;
    rim: string;
    rimIntensity: number;
    accent: string;
  };
  align: 'hero' | 'right' | 'left' | 'top-right' | 'bottom-left';
}

export const REALMS: RealmDefinition[] = [
  {
    id: 'ace',
    name: 'ACE',
    place: 'Beyond the deck.',
    line: 'A digital experience in four dimensions.',
    scrollAnchor: 0,
    range: [0, 0.19],
    textWindow: [0, 0, 0.085, 0.145],
    cameraZ: 10.6,
    centerZ: 0,
    palette: {
      bg: '#171315',
      fog: '#260b11',
      fogDensity: 0.022,
      ambient: '#3b1018',
      ambientIntensity: 0.52,
      key: '#e8ddd0',
      keyIntensity: 2.35,
      rim: '#871d27',
      rimIntensity: 3.1,
      accent: '#a88a63',
    },
    align: 'hero',
  },
  {
    id: 'hearts',
    name: 'Hearts',
    place: 'The Red Chamber',
    line: 'Crimson stone holds its breath beneath falling petals.',
    scrollAnchor: 0.285,
    range: [0.19, 0.40],
    textWindow: [0.215, 0.255, 0.34, 0.39],
    cameraZ: -31,
    centerZ: -44,
    palette: {
      bg: '#21080e',
      fog: '#3b1018',
      fogDensity: 0.026,
      ambient: '#5c1420',
      ambientIntensity: 0.65,
      key: '#e8ddd0',
      keyIntensity: 2.05,
      rim: '#b87980',
      rimIntensity: 2.8,
      accent: '#871d27',
    },
    align: 'right',
  },
  {
    id: 'spades',
    name: 'Spades',
    place: 'The Obsidian Garden',
    line: 'Iron spires rise from black glass where the deck splits in two.',
    scrollAnchor: 0.51,
    range: [0.40, 0.62],
    textWindow: [0.44, 0.48, 0.565, 0.615],
    cameraZ: -75,
    centerZ: -88,
    palette: {
      bg: '#141113',
      fog: '#171315',
      fogDensity: 0.024,
      ambient: '#2a2427',
      ambientIntensity: 0.55,
      key: '#e8ddd0',
      keyIntensity: 2.45,
      rim: '#aaa5a5',
      rimIntensity: 3.1,
      accent: '#aaa5a5',
    },
    align: 'left',
  },
  {
    id: 'diamonds',
    name: 'Diamonds',
    place: 'The Golden Archive',
    line: 'Brass vaults preserve every face turned away from sight.',
    scrollAnchor: 0.735,
    range: [0.62, 0.84],
    textWindow: [0.665, 0.705, 0.785, 0.83],
    cameraZ: -119,
    centerZ: -132,
    palette: {
      bg: '#1b1412',
      fog: '#2a1a16',
      fogDensity: 0.021,
      ambient: '#4a3525',
      ambientIntensity: 0.68,
      key: '#f0e2c8',
      keyIntensity: 2.55,
      rim: '#a88a63',
      rimIntensity: 3.2,
      accent: '#a88a63',
    },
    align: 'top-right',
  },
  {
    id: 'clubs',
    name: 'Clubs',
    place: 'The Forgotten Forest',
    line: 'Roots reclaim the last court in quiet burgundy shade.',
    scrollAnchor: 0.915,
    range: [0.84, 1.0],
    textWindow: [0.865, 0.90, 0.955, 0.985],
    cameraZ: -163,
    centerZ: -176,
    palette: {
      bg: '#171014',
      fog: '#2b1219',
      fogDensity: 0.028,
      ambient: '#3b1018',
      ambientIntensity: 0.62,
      key: '#e8ddd0',
      keyIntensity: 1.95,
      rim: '#b87980',
      rimIntensity: 2.65,
      accent: '#b87980',
    },
    align: 'bottom-left',
  },
];

export const SUIT_NAV_REALMS = REALMS.filter((r) => r.id !== 'ace');

export function getRealmByProgress(p: number): RealmId {
  if (p < 0.19) return 'ace';
  if (p < 0.40) return 'hearts';
  if (p < 0.62) return 'spades';
  if (p < 0.84) return 'diamonds';
  return 'clubs';
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

export function windowOpacity(p: number, [a, b, c, d]: [number, number, number, number]): number {
  if (a === 0 && b === 0) {
    return 1 - smoothstep(c, d, p);
  }
  return smoothstep(a, b, p) * (1 - smoothstep(c, d, p));
}
