import type { RealmId } from '../data/realms';
import type { EndingId } from './saveAdapter';
import type { DiamondsPlate, HeartsSymbol } from '../puzzles/puzzleLogic';
import { HEARTS_SYMBOLS } from '../puzzles/puzzleLogic';

export interface HeldItem {
  kind: 'plate' | 'crown';
  id: string;
  label: string;
  sourceIndex?: number;
}

// High-frequency 3D simulation state read directly in R3F useFrame loops.
export const worldState = {
  // Scroll-synchronized camera progress and local chamber exploration offsets
  rawProgress: 0,
  progress: 0,
  scrollOffsetX: 0,
  scrollOffsetZ: 0,
  px: 0,
  py: 0.65,
  pz: 10.6,
  yaw: 0,
  pitch: -0.02,
  targetYaw: 0,
  targetPitch: -0.02,
  moveGoal: null as { ox: number; oz: number } | null,
  velocity: 0,
  absVelocity: 0,
  scrollToProgress: null as ((p: number, immediate?: boolean) => void) | null,
  setScrollLocked: null as ((locked: boolean) => void) | null,

  // Active interaction & raycast cursor state
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  cardHovered: false,
  hoverPrompt: null as string | null,
  isDraggingLook: false,

  // Opening Ace physical inspection
  aceFlipped: 0,
  targetAceFlipped: 0,
  aceDragX: 0,
  aceDragY: 0,
  targetAceDragX: 0,
  targetAceDragY: 0,

  // Live 3D physical mechanism states mirrored directly inside the chambers
  heartsPillarSteps: [3, 4, 5] as [number, number, number], // Rose, Wax, Key -> solve at 0,1,2 (Thorn, Chalice, Ash)
  spadesRingSteps: [2, 4, 3] as [number, number, number],
  diamondsOrder: ['Crown', 'Mirror', 'Key', 'Scale'] as DiamondsPlate[],
  selectedPlateSlot: null as number | null,
  clubsPathStep: 0,
  finalPlacements: {
    hearts: null as string | null,
    spades: null as string | null,
    diamonds: null as string | null,
    clubs: null as string | null,
  },
  selectedCrownId: null as string | null,

  // World & progression state mirrors
  introProgress: 0,
  introSkipped: false,
  reducedMotion: false,
  isMobile: false,
  isPortrait: false,
  hasTouch: false,
  aspect: 16 / 9,
  viewportClass: 'laptop' as 'small-mobile' | 'mobile' | 'tablet' | 'laptop' | 'desktop',
  activeRealm: 'ace' as RealmId,
  activeEnding: null as EndingId | null,
  unlockedRealms: ['ace', 'hearts'] as RealmId[],
  solvedHearts: false,
  solvedSpades: false,
  solvedDiamonds: false,
  solvedClubs: false,
  solvedFinal: false,
  heartsGateOpen: false,

  // Touch movement flags for mobile play
  touchForward: false,
  touchBack: false,
  touchLeft: false,
  touchRight: false,
};

export function getHeartsSymbolAtStep(step: number): HeartsSymbol {
  return HEARTS_SYMBOLS[((step % 6) + 6) % 6];
}

export function realmFromZ(z: number): RealmId {
  if (z > -22) return 'ace';
  if (z > -66) return 'hearts';
  if (z > -110) return 'spades';
  if (z > -154) return 'diamonds';
  return 'clubs';
}

export function progressFromZ(z: number): number {
  return Math.max(0, Math.min(1, (10.6 - z) / (10.6 + 188.0)));
}

export function teleportToZ(z: number, x = 0, yaw = 0, pitch = -0.02): void {
  const targetP = progressFromZ(z);
  worldState.scrollOffsetX = x;
  worldState.scrollOffsetZ = 0;
  worldState.moveGoal = null;
  worldState.targetYaw = yaw;
  worldState.targetPitch = pitch;
  if (worldState.scrollToProgress) {
    worldState.scrollToProgress(targetP, worldState.reducedMotion);
  } else {
    worldState.rawProgress = targetP;
    worldState.progress = targetP;
    worldState.px = x;
    worldState.pz = z;
  }
}

type UIListener = () => void;
const listeners = new Set<UIListener>();

export function subscribeUI(listener: UIListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyUI(): void {
  for (const fn of listeners) fn();
}

export function setHoverPrompt(text: string | null): void {
  if (worldState.hoverPrompt === text) return;
  worldState.hoverPrompt = text;
  worldState.cardHovered = Boolean(text);
  notifyUI();
}

export function requestCardFlip(force?: boolean): void {
  worldState.targetAceFlipped =
    force !== undefined ? (force ? 1 : 0) : worldState.targetAceFlipped > 0.5 ? 0 : 1;
  notifyUI();
}

export function resetCardInspection(): void {
  worldState.targetAceDragX = 0;
  worldState.targetAceDragY = 0;
  worldState.targetAceFlipped = 0;
  notifyUI();
}

export function setActiveRealmIfChanged(next: RealmId): boolean {
  if (worldState.activeRealm === next) return false;
  worldState.activeRealm = next;
  notifyUI();
  return true;
}
