import { useSyncExternalStore } from 'react';
import { localSaveAdapter, createInitialSave, type AceSaveState, type ChoiceKey, type ChoiceValue, type EndingId } from './saveAdapter';
import type { RealmId } from '../data/realms';
import { HIDDEN_OBJECTS } from '../data/story';
import { worldState } from './experienceStore';

export interface ToastNotice {
  id: number;
  title: string;
  body: string;
}

export type ActiveModal =
  | null
  | { type: 'deck'; tab?: 'cards' | 'clues' | 'endings'; inspectCardId?: string }
  | { type: 'locked'; target: 'spades' | 'diamonds' | 'clubs' | 'altar' }
  | { type: 'puzzle'; realm: 'hearts' | 'spades' | 'diamonds' | 'clubs' | 'final' }
  | { type: 'choice'; realm: ChoiceKey }
  | { type: 'ending'; endingId: EndingId };

let saveState: AceSaveState = typeof window !== 'undefined' ? localSaveAdapter.load() : createInitialSave();
let activeModal: ActiveModal = null;
let toast: ToastNotice | null = null;
let toastTimer: number | null = null;
let toastSeq = 0;

interface GameSnapshot {
  save: AceSaveState;
  modal: ActiveModal;
  toast: ToastNotice | null;
}

let snapshot: GameSnapshot = { save: saveState, modal: activeModal, toast };
const serverSnapshot: GameSnapshot = { save: createInitialSave(), modal: null, toast: null };

function syncWorldFlags(s: AceSaveState): void {
  worldState.activeEnding = s.activeEnding;
  worldState.unlockedRealms = s.unlockedRealms;
  worldState.solvedHearts = Boolean(s.solvedPuzzles.hearts);
  worldState.solvedSpades = Boolean(s.solvedPuzzles.spades);
  worldState.solvedDiamonds = Boolean(s.solvedPuzzles.diamonds);
  worldState.solvedClubs = Boolean(s.solvedPuzzles.clubs);
  worldState.solvedFinal = Boolean(s.solvedPuzzles.final);
  if (s.solvedPuzzles.hearts) {
    worldState.heartsPillarSteps = [0, 1, 2];
    worldState.heartsGateOpen = true;
  }
  if (s.solvedPuzzles.spades) {
    worldState.spadesRingSteps = [0, 0, 0];
  }
  if (s.solvedPuzzles.diamonds) {
    worldState.diamondsOrder = ['Mirror', 'Key', 'Scale', 'Crown'];
  }
  if (s.solvedPuzzles.clubs) {
    worldState.clubsPathStep = 3;
  }
  if (s.solvedPuzzles.final) {
    worldState.finalPlacements = {
      hearts: 'hearts-queen',
      spades: 'spades-jack',
      diamonds: 'diamonds-king',
      clubs: 'clubs-sovereign',
    };
  }
}

syncWorldFlags(saveState);

const listeners = new Set<() => void>();

function emit(): void {
  snapshot = { save: saveState, modal: activeModal, toast };
  listeners.forEach((fn) => fn());
}

function commitSave(next: AceSaveState): void {
  saveState = next;
  syncWorldFlags(next);
  localSaveAdapter.persist(next);
  emit();
}

export function showToast(title: string, body: string, durationMs = 4600): void {
  toastSeq += 1;
  toast = { id: toastSeq, title, body };
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toast = null;
    toastTimer = null;
    emit();
  }, durationMs);
  emit();
}

export function dismissToast(): void {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  toast = null;
  emit();
}

export function openModal(modal: ActiveModal): void {
  activeModal = modal;
  emit();
}

export function closeModal(): void {
  activeModal = null;
  emit();
}

export function collectCard(cardId: string, silent = false, title?: string): boolean {
  if (saveState.collectedCards[cardId]) return false;
  commitSave({
    ...saveState,
    collectedCards: {
      ...saveState.collectedCards,
      [cardId]: {
        collectedAt: new Date().toISOString(),
        reverseRevealed: false,
      },
    },
  });
  if (!silent) {
    showToast('Card collected', title ? `${title} added to your deck.` : 'Added to your deck.');
  }
  return true;
}

export function revealCardReverse(cardId: string): void {
  const entry = saveState.collectedCards[cardId];
  if (!entry || entry.reverseRevealed) return;
  commitSave({
    ...saveState,
    collectedCards: {
      ...saveState.collectedCards,
      [cardId]: { ...entry, reverseRevealed: true },
    },
  });
}

export function discoverObject(objectId: string): boolean {
  if (saveState.discoveredObjects.includes(objectId)) return false;
  const def = HIDDEN_OBJECTS.find((o) => o.id === objectId);
  if (!def) return false;

  const nextCards = { ...saveState.collectedCards };
  if (def.grantCardId && !nextCards[def.grantCardId]) {
    nextCards[def.grantCardId] = {
      collectedAt: new Date().toISOString(),
      reverseRevealed: false,
    };
  }
  const nextClues = saveState.discoveredClues.includes(def.clueId)
    ? saveState.discoveredClues
    : [...saveState.discoveredClues, def.clueId];

  commitSave({
    ...saveState,
    discoveredObjects: [...saveState.discoveredObjects, objectId],
    discoveredClues: nextClues,
    collectedCards: nextCards,
  });

  showToast(
    def.label,
    def.grantCardId ? `${def.memoryText} Card added to your deck.` : def.memoryText,
    5600,
  );
  return true;
}

export function markPuzzleSolved(
  realm: 'hearts' | 'spades' | 'diamonds' | 'clubs',
  unlockRealm?: RealmId,
  awardCardId?: string,
): void {
  const nextUnlocked =
    unlockRealm && !saveState.unlockedRealms.includes(unlockRealm)
      ? [...saveState.unlockedRealms, unlockRealm]
      : saveState.unlockedRealms;

  const nextCards = { ...saveState.collectedCards };
  if (awardCardId && !nextCards[awardCardId]) {
    nextCards[awardCardId] = {
      collectedAt: new Date().toISOString(),
      reverseRevealed: false,
    };
  }

  commitSave({
    ...saveState,
    unlockedRealms: nextUnlocked,
    solvedPuzzles: { ...saveState.solvedPuzzles, [realm]: true },
    collectedCards: nextCards,
  });
}

export function recordDecision(realm: ChoiceKey, value: ChoiceValue): void {
  commitSave({
    ...saveState,
    decisions: { ...saveState.decisions, [realm]: value },
  });
}

export function unlockEnding(endingId: EndingId): void {
  const nextEndings = saveState.endingsUnlocked.includes(endingId)
    ? saveState.endingsUnlocked
    : [...saveState.endingsUnlocked, endingId];
  commitSave({
    ...saveState,
    solvedPuzzles: { ...saveState.solvedPuzzles, final: true },
    endingsUnlocked: nextEndings,
    activeEnding: endingId,
  });
}

export function clearActiveEndingPreview(): void {
  commitSave({
    ...saveState,
    activeEnding: null,
  });
}

export function setAudioVolume(volume: number): void {
  const v = Math.max(0, Math.min(1, volume));
  commitSave({
    ...saveState,
    audioVolume: v,
  });
}

export function resetAllProgress(): void {
  localSaveAdapter.clear();
  activeModal = null;
  saveState = createInitialSave();
  worldState.activeEnding = null;
  worldState.targetAceFlipped = 0;
  worldState.heartsGateOpen = false;
  worldState.heartsPillarSteps = [3, 4, 5];
  worldState.spadesRingSteps = [2, 4, 3];
  worldState.diamondsOrder = ['Crown', 'Mirror', 'Key', 'Scale'];
  worldState.selectedPlateSlot = null;
  worldState.clubsPathStep = 0;
  worldState.finalPlacements = { hearts: null, spades: null, diamonds: null, clubs: null };
  worldState.selectedCrownId = null;
  syncWorldFlags(saveState);
  emit();
  showToast('Deck reset', 'All chambers, cards, and choices have returned to the beginning.');
}

export function isRealmUnlocked(realm: RealmId, s: AceSaveState = saveState): boolean {
  return s.unlockedRealms.includes(realm);
}

export function isFinalHandUnlocked(s: AceSaveState = saveState): boolean {
  return Boolean(s.solvedPuzzles.hearts && s.solvedPuzzles.spades && s.solvedPuzzles.diamonds && s.solvedPuzzles.clubs);
}

export function getSaveSnapshot(): AceSaveState {
  return saveState;
}

export function useGameState() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => serverSnapshot,
  );
}
