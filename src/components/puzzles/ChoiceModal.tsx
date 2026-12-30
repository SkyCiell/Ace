import { BRANCH_CHOICES } from '../../data/story';
import type { ChoiceKey } from '../../state/saveAdapter';
import { recordDecision, useGameState, showToast } from '../../state/gameStore';
import { ambientAudio } from '../../audio/ambientAudio';

export function ChoiceModal({ realm, onClose }: { realm: ChoiceKey; onClose: () => void }) {
  const { save } = useGameState();
  const def = BRANCH_CHOICES[realm];
  const current = save.decisions[realm];

  const pick = (value: 'preserve' | 'release', line: string) => {
    recordDecision(realm, value);
    ambientAudio.playDiscovery();
    showToast('Oath recorded', line);
    onClose();
  };

  return (
    <div className="ace-puzzle-panel">
      <div className="ace-puzzle-header">
        <h2 className="ace-puzzle-title">{def.prompt}</h2>
        <button type="button" className="ace-modal-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ace-choice-pair">
        <button
          type="button"
          className={`ace-choice-card ${current === 'preserve' ? 'is-chosen' : ''}`}
          onClick={() => pick('preserve', def.preserveLine)}
        >
          <span className="ace-choice-heading">{def.preserveLabel}</span>
          <span className="ace-choice-body">{def.preserveLine}</span>
        </button>
        <button
          type="button"
          className={`ace-choice-card ${current === 'release' ? 'is-chosen' : ''}`}
          onClick={() => pick('release', def.releaseLine)}
        >
          <span className="ace-choice-heading">{def.releaseLabel}</span>
          <span className="ace-choice-body">{def.releaseLine}</span>
        </button>
      </div>
    </div>
  );
}
