import { useState } from 'react';
import { checkClubsStep, type CompassDirection } from '../../puzzles/puzzleLogic';
import { markPuzzleSolved, openModal, useGameState } from '../../state/gameStore';
import { HIDDEN_OBJECTS } from '../../data/story';
import { ambientAudio } from '../../audio/ambientAudio';
import { worldState } from '../../state/experienceStore';

const FORKS: { title: string; landmark: Record<CompassDirection, string> }[] = [
  {
    title: 'First clearing',
    landmark: {
      North: 'Hollow Thorn',
      East: 'Pale Rose',
      South: 'Black Pond',
      West: 'Collapsed Arch',
    },
  },
  {
    title: 'Second clearing',
    landmark: {
      North: 'Iron Gate',
      East: 'Silent Bark',
      South: 'Sunken Root',
      West: 'Broken Bench',
    },
  },
  {
    title: 'Final clearing',
    landmark: {
      North: 'Trefoil Arch',
      East: 'Fogged Clearing',
      South: 'Deep Moss',
      West: 'Dry Bough',
    },
  },
];

export function ClubsPuzzle({ onClose }: { onClose: () => void }) {
  const { save } = useGameState();
  const [step, setStep] = useState(save.solvedPuzzles.clubs ? 3 : 0);
  const [feedback, setFeedback] = useState('');
  const [solved, setSolved] = useState(Boolean(save.solvedPuzzles.clubs));

  const clues = HIDDEN_OBJECTS.filter(
    (o) => (o.realm === 'clubs' || o.id === 'obj-diamonds-codex') && save.discoveredClues.includes(o.clueId),
  );

  const choose = (dir: CompassDirection) => {
    if (solved) return;
    const res = checkClubsStep(step, dir);
    setFeedback(res.message);
    if (res.correct) {
      if (res.completed) {
        setStep(3);
        worldState.clubsPathStep = 3;
        setSolved(true);
        markPuzzleSolved('clubs', undefined, 'clubs-sovereign');
        ambientAudio.playUnlockSwell();
      } else {
        setStep((s) => {
          const ns = s + 1;
          worldState.clubsPathStep = ns;
          return ns;
        });
        ambientAudio.playDiscovery();
      }
    } else {
      setStep(0);
      worldState.clubsPathStep = 0;
      ambientAudio.playErrorThud();
    }
  };

  const activeFork = FORKS[Math.min(step, 2)];

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <div>
          <h2 className="ace-puzzle-title">The Hidden Pathway</h2>
          <p className="ace-puzzle-sub">
            {solved
              ? 'All three clearings stand open toward the converged deck.'
              : `${activeFork.title}: choose which waystone carries your lantern forward.`}
          </p>
        </div>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      {!solved && (
        <div className="ace-compass-grid">
          {(['North', 'West', 'East', 'South'] as CompassDirection[]).map((dir) => (
            <button
              key={dir}
              type="button"
              className={`ace-compass-btn ace-dir-${dir.toLowerCase()}`}
              onClick={() => choose(dir)}
            >
              <span className="ace-compass-dir">{dir}</span>
              <span className="ace-compass-mark">{activeFork.landmark[dir]}</span>
            </button>
          ))}
        </div>
      )}

      <div className="ace-clue-strip">
        {clues.length > 0 ? (
          clues.map((c) => (
            <p key={c.clueId} className="ace-clue-line">
              {c.clueText}
            </p>
          ))
        ) : (
          <p className="ace-clue-line ace-clue-muted">
            Inspect the mossy relics beneath the twisted arches or review the Gilded Codex from Diamonds.
          </p>
        )}
      </div>

      {feedback && (
        <p className={`ace-puzzle-feedback ${solved ? 'is-solved' : 'is-warn'}`} role="status">
          {feedback}
        </p>
      )}

      <div className="ace-puzzle-actions">
        {solved && (
          <>
            <button
              type="button"
              className="ace-primary-btn"
              onClick={() => {
                onClose();
                worldState.scrollToProgress?.(1.0, worldState.reducedMotion);
              }}
            >
              Enter Final Altar
            </button>
            <button
              type="button"
              className="ace-quiet-btn"
              onClick={() => openModal({ type: 'choice', realm: 'clubs' })}
            >
              {save.decisions.clubs ? 'Review Forest promise' : 'Make Forest promise'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
