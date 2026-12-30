import { useState } from 'react';
import {
  DIAMONDS_PLATES,
  checkDiamondsOrder,
  type DiamondsPlate,
} from '../../puzzles/puzzleLogic';
import { markPuzzleSolved, openModal, useGameState } from '../../state/gameStore';
import { HIDDEN_OBJECTS } from '../../data/story';
import { ambientAudio } from '../../audio/ambientAudio';
import { worldState } from '../../state/experienceStore';

const PLATE_NOTES: Record<DiamondsPlate, string> = {
  Mirror: 'First sight of the fracture',
  Key: 'Iron forged for four rooms',
  Scale: 'Debts weighed beneath gold',
  Crown: 'Silence laid across the ledger',
};

export function DiamondsPuzzle({ onClose }: { onClose: () => void }) {
  const { save } = useGameState();
  const [slots, setSlots] = useState<(DiamondsPlate | null)[]>(
    save.solvedPuzzles.diamonds ? ['Mirror', 'Key', 'Scale', 'Crown'] : ['Crown', 'Mirror', 'Key', 'Scale'],
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(Boolean(save.solvedPuzzles.diamonds));

  const clues = HIDDEN_OBJECTS.filter(
    (o) => (o.realm === 'diamonds' || o.id === 'obj-spades-shard') && save.discoveredClues.includes(o.clueId),
  );

  const handleSlotClick = (idx: number) => {
    if (solved) return;
    ambientAudio.playPuzzleClick(1.0 + idx * 0.08);
    if (selectedIdx === null) {
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    setSlots((prev) => {
      const next = [...prev];
      const tmp = next[selectedIdx];
      next[selectedIdx] = next[idx];
      next[idx] = tmp;
      return next;
    });
    setSelectedIdx(null);
    setFeedback('');
  };

  const handleVerify = () => {
    const res = checkDiamondsOrder(slots);
    setFeedback(res.message);
    if (res.solved) {
      setSolved(true);
      markPuzzleSolved('diamonds', 'clubs', 'diamonds-king');
      ambientAudio.playUnlockSwell();
    } else {
      ambientAudio.playErrorThud();
    }
  };

  // Preserve unused check guard cleanly by documenting available plates.
  void DIAMONDS_PLATES;

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <div>
          <h2 className="ace-puzzle-title">Archive Ledger Order</h2>
          <p className="ace-puzzle-sub">Select any two gilded plates to swap their place from earliest to last.</p>
        </div>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ace-plate-row">
        {slots.map((plate, idx) => (
          <button
            key={idx}
            type="button"
            className={`ace-plate-slot ${selectedIdx === idx ? 'is-selected' : ''} ${solved ? 'is-solved' : ''}`}
            onClick={() => handleSlotClick(idx)}
          >
            <span className="ace-plate-name">{plate ?? 'Empty'}</span>
            {plate && <span className="ace-plate-note">{PLATE_NOTES[plate]}</span>}
          </button>
        ))}
      </div>

      <div className="ace-clue-strip">
        {clues.length > 0 ? (
          clues.map((c) => (
            <p key={c.clueId} className="ace-clue-line">
              {c.clueText}
            </p>
          ))
        ) : (
          <p className="ace-clue-line ace-clue-muted">
            Inspect the mirror, scale, and codex across The Golden Archive for the true chronology.
          </p>
        )}
      </div>

      {feedback && (
        <p className={`ace-puzzle-feedback ${solved ? 'is-solved' : 'is-warn'}`} role="status">
          {feedback}
        </p>
      )}

      <div className="ace-puzzle-actions">
        {!solved ? (
          <button type="button" className="ace-primary-btn" onClick={handleVerify}>
            Bind ledger
          </button>
        ) : (
          <>
            <button
              type="button"
              className="ace-primary-btn"
              onClick={() => {
                onClose();
                worldState.scrollToProgress?.(0.87, worldState.reducedMotion);
              }}
            >
              Enter Clubs
            </button>
            <button
              type="button"
              className="ace-quiet-btn"
              onClick={() => openModal({ type: 'choice', realm: 'diamonds' })}
            >
              {save.decisions.diamonds ? 'Review Archive choice' : 'Choose the ledger fate'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
