import type { RealmId } from '../data/realms';

export type EndingId = 'reunion' | 'severance' | 'vault';
export type ChoiceKey = 'hearts' | 'spades' | 'diamonds' | 'clubs';
export type ChoiceValue = 'preserve' | 'release';

export interface CollectedCardEntry {
  collectedAt: string;
  reverseRevealed: boolean;
}

export interface AceSaveState {
  version: 1;
  unlockedRealms: RealmId[];
  collectedCards: Record<string, CollectedCardEntry>;
  discoveredObjects: string[];
  discoveredClues: string[];
  solvedPuzzles: Record<string, boolean>;
  decisions: Partial<Record<ChoiceKey, ChoiceValue>>;
  endingsUnlocked: EndingId[];
  activeEnding: EndingId | null;
  audioVolume: number;
  updatedAt: string;
}

const STORAGE_KEY = 'ace_universe_save_v1';

export function createInitialSave(): AceSaveState {
  return {
    version: 1,
    unlockedRealms: ['ace', 'hearts'],
    collectedCards: {
      'ace-spades': {
        collectedAt: new Date().toISOString(),
        reverseRevealed: false,
      },
    },
    discoveredObjects: [],
    discoveredClues: [],
    solvedPuzzles: {},
    decisions: {},
    endingsUnlocked: [],
    activeEnding: null,
    audioVolume: 0.45,
    updatedAt: new Date().toISOString(),
  };
}

export interface SaveAdapter {
  load: () => AceSaveState;
  persist: (state: AceSaveState) => void;
  clear: () => void;
}

function sanitizeSave(raw: unknown): AceSaveState {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AceSaveState>;
  if (obj.version !== 1) return base;

  const unlocked = Array.isArray(obj.unlockedRealms)
    ? Array.from(new Set<RealmId>(['ace', 'hearts', ...obj.unlockedRealms]))
    : base.unlockedRealms;

  const collected =
    obj.collectedCards && typeof obj.collectedCards === 'object'
      ? { ...base.collectedCards, ...obj.collectedCards }
      : base.collectedCards;

  return {
    version: 1,
    unlockedRealms: unlocked,
    collectedCards: collected,
    discoveredObjects: Array.isArray(obj.discoveredObjects) ? Array.from(new Set(obj.discoveredObjects)) : [],
    discoveredClues: Array.isArray(obj.discoveredClues) ? Array.from(new Set(obj.discoveredClues)) : [],
    solvedPuzzles: obj.solvedPuzzles && typeof obj.solvedPuzzles === 'object' ? { ...obj.solvedPuzzles } : {},
    decisions: obj.decisions && typeof obj.decisions === 'object' ? { ...obj.decisions } : {},
    endingsUnlocked: Array.isArray(obj.endingsUnlocked) ? Array.from(new Set(obj.endingsUnlocked)) : [],
    activeEnding:
      obj.activeEnding === 'reunion' || obj.activeEnding === 'severance' || obj.activeEnding === 'vault'
        ? obj.activeEnding
        : null,
    audioVolume:
      typeof obj.audioVolume === 'number' && Number.isFinite(obj.audioVolume)
        ? Math.max(0, Math.min(1, obj.audioVolume))
        : 0.45,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : base.updatedAt,
  };
}

// Storage boundary kept behind an adapter so a backend API can replace localStorage later.
export const localSaveAdapter: SaveAdapter = {
  load() {
    try {
      const text = window.localStorage.getItem(STORAGE_KEY);
      if (!text) return createInitialSave();
      return sanitizeSave(JSON.parse(text));
    } catch {
      return createInitialSave();
    }
  },
  persist(state: AceSaveState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
    } catch {
      // Ignore quota or privacy-mode storage errors without breaking gameplay.
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  },
};
