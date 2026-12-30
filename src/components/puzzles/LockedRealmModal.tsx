import { openModal, useGameState } from '../../state/gameStore';
import { worldState } from '../../state/experienceStore';
import { ambientAudio } from '../../audio/ambientAudio';

interface LockCopy {
  title: string;
  subtitle: string;
  reason: string;
  minigameRealm: 'hearts' | 'spades' | 'diamonds' | 'clubs';
  minigameLabel: string;
  anchor: number;
}

const LOCK_META: Record<'spades' | 'diamonds' | 'clubs' | 'altar', LockCopy> = {
  spades: {
    title: 'The Obsidian Garden is sealed',
    subtitle: 'Iron doors stand locked beyond The Red Chamber.',
    reason: 'Reconstruct the fragmented Heart card illustration in Hearts to break the crimson seal and open Spades.',
    minigameRealm: 'hearts',
    minigameLabel: 'Begin Hearts minigame',
    anchor: 0.23,
  },
  diamonds: {
    title: 'The Golden Archive is sealed',
    subtitle: 'The faceted aperture stays closed past Spades.',
    reason: 'Align the three rotating iron conduit rings in The Obsidian Garden to unlock Diamonds.',
    minigameRealm: 'spades',
    minigameLabel: 'Begin Spades minigame',
    anchor: 0.455,
  },
  clubs: {
    title: 'The Forgotten Forest is sealed',
    subtitle: 'Gilded brass gates bar the path beyond the archive.',
    reason: 'Arrange the four engraved archive plates in chronological order to open Clubs.',
    minigameRealm: 'diamonds',
    minigameLabel: 'Begin Diamonds minigame',
    anchor: 0.68,
  },
  altar: {
    title: 'The Final Hand awaits',
    subtitle: 'All four Sovereign seals must be broken before the altar wakes.',
    reason: 'Complete the remaining chamber minigame to gather the final crown and part the forest canopy.',
    minigameRealm: 'clubs',
    minigameLabel: 'Open next minigame',
    anchor: 0.87,
  },
};

export function LockedRealmModal({
  target,
  onClose,
}: {
  target: 'spades' | 'diamonds' | 'clubs' | 'altar';
  onClose: () => void;
}) {
  const { save } = useGameState();
  const base = LOCK_META[target];

  // For the Final Altar, route straight to the earliest unsolved realm minigame.
  let launchRealm = base.minigameRealm;
  let launchAnchor = base.anchor;
  let launchLabel = base.minigameLabel;
  if (target === 'altar') {
    if (!save.solvedPuzzles.hearts) {
      launchRealm = 'hearts';
      launchAnchor = 0.23;
      launchLabel = 'Begin Hearts minigame';
    } else if (!save.solvedPuzzles.spades) {
      launchRealm = 'spades';
      launchAnchor = 0.455;
      launchLabel = 'Begin Spades minigame';
    } else if (!save.solvedPuzzles.diamonds) {
      launchRealm = 'diamonds';
      launchAnchor = 0.68;
      launchLabel = 'Begin Diamonds minigame';
    } else {
      launchRealm = 'clubs';
      launchAnchor = 0.87;
      launchLabel = 'Begin Clubs minigame';
    }
  }

  const handleStart = () => {
    ambientAudio.playPuzzleClick(1.0);
    worldState.heartsGateOpen = true;
    worldState.scrollToProgress?.(launchAnchor, worldState.reducedMotion);
    openModal({ type: 'puzzle', realm: launchRealm });
  };

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <h2 className="ace-puzzle-title">{base.title}</h2>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <p className="ace-clue-line">{base.reason}</p>

      <div className="ace-puzzle-actions">
        <button type="button" className="ace-primary-btn" onClick={handleStart}>
          {launchLabel}
        </button>
        <button type="button" className="ace-quiet-btn" onClick={onClose}>
          Return
        </button>
      </div>
    </div>
  );
}
