import { useState } from 'react';
import { markPuzzleSolved, openModal, useGameState } from '../../state/gameStore';
import { worldState } from '../../state/experienceStore';
import { ambientAudio } from '../../audio/ambientAudio';

const INITIAL_TURNS: [number, number, number, number] = [1, 2, 3, 1];

// Each quadrant clips the same ornate Queen of Hearts SVG and rotates 90 degrees per click.
function HeartFragmentTile({ index, turns, solved }: { index: number; turns: number; solved: boolean }) {
  const vx = (index % 2) * 100;
  const vy = Math.floor(index / 2) * 100;

  return (
    <div
      className="ace-fragment-art"
      style={{
        transform: `rotate(${turns * 90}deg)`,
        borderColor: solved ? '#a88a63' : undefined,
      }}
    >
      <svg viewBox={`${vx} ${vy} 100 100`} width="100%" height="100%" aria-hidden="true">
        <rect x="0" y="0" width="200" height="200" fill="#23080e" />
        <rect x="10" y="10" width="180" height="180" rx="14" fill="none" stroke="#a88a63" strokeWidth="3" />
        <rect x="20" y="20" width="160" height="160" rx="8" fill="none" stroke="#e8ddd0" strokeOpacity="0.45" strokeWidth="1.4" />
        <circle cx="100" cy="100" r="68" fill="none" stroke="#a88a63" strokeWidth="1.5" strokeDasharray="4 4" />
        <path
          d="M100 150 C52 114 44 68 70 54 C86 46 96 58 100 68 C104 58 114 46 130 54 C156 68 148 114 100 150 Z"
          fill="#871d27"
          stroke="#e8ddd0"
          strokeWidth="3"
        />
        <path d="M74 44 L84 28 L100 40 L116 28 L126 44 Z" fill="none" stroke="#a88a63" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="5" fill="#a88a63" />
        <circle cx="168" cy="32" r="5" fill="#a88a63" />
        <circle cx="32" cy="168" r="5" fill="#a88a63" />
        <circle cx="168" cy="168" r="5" fill="#a88a63" />
      </svg>
    </div>
  );
}

export function HeartsPuzzle({ onClose }: { onClose: () => void }) {
  const { save } = useGameState();
  const [turns, setTurns] = useState<[number, number, number, number]>(
    save.solvedPuzzles.hearts ? [0, 0, 0, 0] : INITIAL_TURNS,
  );
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(Boolean(save.solvedPuzzles.hearts));

  const rotateTile = (idx: 0 | 1 | 2 | 3) => {
    if (solved) return;
    ambientAudio.playPuzzleClick(0.88 + idx * 0.1);
    setTurns((prev) => {
      const next = [...prev] as [number, number, number, number];
      next[idx] = (prev[idx] + 1) % 4;
      if (next.every((t) => t === 0)) {
        setSolved(true);
        worldState.heartsGateOpen = true;
        worldState.heartsPillarSteps = [0, 1, 2];
        markPuzzleSolved('hearts', 'spades', 'hearts-queen');
        ambientAudio.playUnlockSwell();
        setFeedback('The Queen of Hearts is whole. The Obsidian Garden gate has swung open.');
      } else {
        setFeedback('');
      }
      return next;
    });
  };

  const handleCheck = () => {
    const aligned = turns.filter((t) => t === 0).length;
    if (aligned === 4) return;
    ambientAudio.playErrorThud();
    setFeedback(`${aligned} of 4 fragments face upright. Rotate each quarter until the border and heart meet cleanly.`);
  };

  const handleRetry = () => {
    setTurns(INITIAL_TURNS);
    setFeedback('');
  };

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <h2 className="ace-puzzle-title">Fragmented Heart Card</h2>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className={`ace-fragment-grid ${solved ? 'is-solved' : ''}`} role="group" aria-label="Four rotatable card fragments">
        {turns.map((t, idx) => (
          <button
            key={idx}
            type="button"
            className="ace-fragment-btn"
            aria-label={`Rotate card shard ${idx + 1}, currently ${t * 90} degrees`}
            onClick={() => rotateTile(idx as 0 | 1 | 2 | 3)}
          >
            <HeartFragmentTile index={idx} turns={t} solved={solved} />
          </button>
        ))}
      </div>

      {feedback && (
        <p className={`ace-puzzle-feedback ${solved ? 'is-solved' : 'is-warn'}`} role="status">
          {feedback}
        </p>
      )}

      <div className="ace-puzzle-actions">
        {!solved ? (
          <>
            <button type="button" className="ace-primary-btn" onClick={handleCheck}>
              Check seal
            </button>
            <button type="button" className="ace-quiet-btn" onClick={handleRetry}>
              Scramble shards
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="ace-primary-btn"
              onClick={() => {
                onClose();
                worldState.scrollToProgress?.(0.455, worldState.reducedMotion);
              }}
            >
              Enter Spades
            </button>
            <button
              type="button"
              className="ace-quiet-btn"
              onClick={() => openModal({ type: 'choice', realm: 'hearts' })}
            >
              {save.decisions.hearts ? 'Review Heart vow' : 'Make Heart vow'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
