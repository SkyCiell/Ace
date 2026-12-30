import { ENDINGS } from '../../data/story';
import type { EndingId } from '../../state/saveAdapter';
import { openModal } from '../../state/gameStore';

export function EndingModal({
  endingId,
  onClose,
  onGoAltar,
}: {
  endingId: EndingId;
  onClose: () => void;
  onGoAltar: () => void;
}) {
  const ending = ENDINGS[endingId];

  return (
    <div className="ace-puzzle-panel ace-ending-panel" style={{ borderColor: ending.accent }}>
      <h2 className="ace-ending-title">{ending.title}</h2>
      <p className="ace-ending-body">{ending.body}</p>
      <div className="ace-puzzle-actions">
        <button
          type="button"
          className="ace-primary-btn"
          onClick={() => {
            onGoAltar();
            onClose();
          }}
        >
          Witness the altered altar
        </button>
        <button
          type="button"
          className="ace-quiet-btn"
          onClick={() => openModal({ type: 'puzzle', realm: 'final' })}
        >
          Turn the covenant again
        </button>
        <button
          type="button"
          className="ace-quiet-btn"
          onClick={() => openModal({ type: 'deck', tab: 'endings' })}
        >
          View endings archive
        </button>
      </div>
    </div>
  );
}
