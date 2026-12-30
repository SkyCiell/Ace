import { useState } from 'react';
import { checkSpadesDial } from '../../puzzles/puzzleLogic';
import { markPuzzleSolved, openModal, useGameState } from '../../state/gameStore';
import { HIDDEN_OBJECTS } from '../../data/story';
import { ambientAudio } from '../../audio/ambientAudio';
import { worldState } from '../../state/experienceStore';

const RING_LABELS = ['Outer ring', 'Middle ring', 'Inner ring'] as const;

export function SpadesPuzzle({ onClose }: { onClose: () => void }) {
  const { save } = useGameState();
  const [steps, setSteps] = useState<[number, number, number]>(
    save.solvedPuzzles.spades ? [0, 0, 0] : [2, 4, 3],
  );
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(Boolean(save.solvedPuzzles.spades));

  const clues = HIDDEN_OBJECTS.filter(
    (o) => (o.realm === 'spades' || o.id === 'obj-hearts-thorn') && save.discoveredClues.includes(o.clueId),
  );

  const rotateRing = (idx: 0 | 1 | 2, delta = 1) => {
    if (solved) return;
    ambientAudio.playPuzzleClick(0.75 + idx * 0.22);
    setSteps((prev) => {
      const next = [...prev] as [number, number, number];
      next[idx] = (prev[idx] + delta + 6) % 6;
      worldState.spadesRingSteps = next;
      return next;
    });
    setFeedback('');
  };

  const handleConfirm = () => {
    const res = checkSpadesDial(steps);
    setFeedback(res.message);
    if (res.solved) {
      setSolved(true);
      markPuzzleSolved('spades', 'diamonds', 'spades-jack');
      ambientAudio.playUnlockSwell();
    } else {
      ambientAudio.playErrorThud();
    }
  };

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <div>
          <h2 className="ace-puzzle-title">Obsidian Conduit Dial</h2>
          <p className="ace-puzzle-sub">Rotate all three notched rings so every silver gate aligns straight North.</p>
        </div>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ace-conduit-stage">
        <svg viewBox="0 0 260 260" className="ace-conduit-svg" aria-label="Three concentric rotating iron rings">
          {/* North Spire indicator */}
          <polygon points="130,8 122,22 138,22" fill={solved ? '#e8ddd0' : '#a88a63'} />
          <line
            x1="130"
            y1="24"
            x2="130"
            y2="130"
            stroke={solved ? '#e8ddd0' : 'rgba(170,165,165,0.28)'}
            strokeWidth={solved ? '2' : '1'}
            strokeDasharray={solved ? undefined : '4 4'}
          />

          {[96, 68, 42].map((radius, idx) => {
            const rot = steps[idx] * 60;
            const aligned = steps[idx] === 0;
            return (
              <g
                key={radius}
                transform={`rotate(${rot} 130 130)`}
                style={{ transition: 'transform 0.35s cubic-bezier(0.22,1,0.36,1)', cursor: 'pointer' }}
                onClick={() => rotateRing(idx as 0 | 1 | 2, 1)}
              >
                <circle
                  cx="130"
                  cy="130"
                  r={radius}
                  fill="none"
                  stroke={aligned ? '#e8ddd0' : idx === 0 ? '#aaa5a5' : '#a88a63'}
                  strokeWidth={idx === 0 ? 11 : 9}
                  strokeOpacity={aligned ? 0.92 : 0.48}
                />
                {/* Alignment notch at North (12 o'clock before rotation) */}
                <rect
                  x="125"
                  y={130 - radius - 8}
                  width="10"
                  height="16"
                  fill={aligned ? '#a88a63' : '#171315'}
                  stroke="#e8ddd0"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
          <circle cx="130" cy="130" r="10" fill={solved ? '#a88a63' : '#2a2427'} stroke="#e8ddd0" strokeWidth="1.5" />
        </svg>

        <div className="ace-conduit-controls">
          {RING_LABELS.map((label, idx) => (
            <button
              key={label}
              type="button"
              className={`ace-ring-btn ${steps[idx] === 0 ? 'is-aligned' : ''}`}
              onClick={() => rotateRing(idx as 0 | 1 | 2, 1)}
            >
              <span>{label}</span>
              <span>{steps[idx] === 0 ? 'North' : `${steps[idx] * 60}°`}</span>
            </button>
          ))}
        </div>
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
            Inspect the iron lantern and crest hidden inside The Obsidian Garden.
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
          <button type="button" className="ace-primary-btn" onClick={handleConfirm}>
            Lock conduit
          </button>
        ) : (
          <>
            <button
              type="button"
              className="ace-primary-btn"
              onClick={() => {
                onClose();
                worldState.scrollToProgress?.(0.68, worldState.reducedMotion);
              }}
            >
              Enter Diamonds
            </button>
            <button
              type="button"
              className="ace-quiet-btn"
              onClick={() => openModal({ type: 'choice', realm: 'spades' })}
            >
              {save.decisions.spades ? 'Review Garden verdict' : 'Make Garden verdict'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
